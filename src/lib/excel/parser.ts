import type {
  ImportPreview, MovimientoImportado, NominaCandidata,
  LocalDateString, MovimientoHash, CategoriaId,
} from '@/types'

// Detecta si el workbook es formato CaixaBank
function isCaixaBank(sheet: unknown[][]): boolean {
  const flat = sheet.slice(0, 5).flat().map((v) => String(v ?? '').toUpperCase())
  return (
    flat.some((v) => v.includes('F. VALOR') || v.includes('F.VALOR')) &&
    flat.some((v) => v.includes('IMPORTE')) &&
    flat.some((v) => v.includes('DESCRIPCI'))
  )
}

// Parsea fecha DD/MM/YYYY → YYYY-MM-DD local
function parseFechaCaixaBank(s: string): LocalDateString | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim())
  if (!match) return null
  const [, d, m, y] = match
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` as LocalDateString
}

// Parsea importe: '1.234,56' → 1234.56 | '-45,20' → -45.20
function parseImporte(s: string): number {
  const clean = String(s).replace(/\./g, '').replace(',', '.').trim()
  return parseFloat(clean)
}

// Hash determinista para dedup
function hashMovimiento(
  fecha: string, importe: number, concepto: string,
): MovimientoHash {
  return `${fecha}|${importe.toFixed(2)}|${concepto.trim().toLowerCase()}` as MovimientoHash
}

// Color determinista por nombre de categoría
const PALETA = [
  '#4ade80', '#38bdf8', '#f97316', '#fb7185', '#c084fc',
  '#fbbf24', '#e879f9', '#818cf8', '#34d399', '#2dd4bf',
  '#a78bfa', '#f472b6', '#fb923c', '#86efac', '#67e8f9',
  '#d946ef',
]

export function colorParaCategoria(nombre: string): string {
  let hash = 0
  for (let i = 0; i < nombre.length; i++) {
    hash = (hash * 31 + nombre.charCodeAt(i)) & 0xffffffff
  }
  return PALETA[Math.abs(hash) % PALETA.length]
}

export function slugCategoria(nombre: string): CategoriaId {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') as CategoriaId
}

interface ParseOptions {
  hashesExistentes: Set<string>
}

export async function parseExcelCaixaBank(
  file: File,
  opts: ParseOptions,
): Promise<ImportPreview> {
  // SheetJS: dynamic import para no inflar el bundle inicial
  const XLSX = await import('xlsx')

  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array', cellDates: false })
  const sheetName = wb.SheetNames[0]
  const sheet = wb.Sheets[sheetName]

  // Convierte a array de arrays
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: '',
  }) as unknown[][]

  if (!isCaixaBank(rows)) {
    throw new Error('Formato de extracto no reconocido. Solo se admite CaixaBank por ahora.')
  }

  // Busca la fila de headers (contiene 'F. VALOR' o 'F.VALOR')
  let headerRowIdx = -1
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i].map((v) => String(v ?? '').toUpperCase())
    if (row.some((v) => v.includes('F. VALOR') || v.includes('F.VALOR'))) {
      headerRowIdx = i
      break
    }
  }

  if (headerRowIdx < 0) throw new Error('No se encontró la fila de cabecera')

  const headers = rows[headerRowIdx].map((v) => String(v ?? '').toUpperCase().trim())

  const colFecha = headers.findIndex((h) => h.includes('F. VALOR') || h.includes('F.VALOR'))
  const colCategoria = headers.findIndex((h) => h === 'CATEGORÍA' || h === 'CATEGORIA')
  const colSubcat = headers.findIndex((h) => h === 'SUBCATEGORÍA' || h === 'SUBCATEGORIA')
  const colDesc = headers.findIndex((h) => h.includes('DESCRIPCI'))
  const colImporte = headers.findIndex((h) => h.includes('IMPORTE'))
  const colSaldo = headers.findIndex((h) => h.includes('SALDO'))

  if (colFecha < 0 || colDesc < 0 || colImporte < 0) {
    throw new Error('Columnas requeridas no encontradas en el extracto')
  }

  const dataRows = rows.slice(headerRowIdx + 1).filter((r) =>
    r.some((v) => String(v ?? '').trim() !== '')
  )

  // El extracto viene en orden descendente (índice 0 = más reciente)
  const movimientos: MovimientoImportado[] = []
  let saldoDetectado: number | undefined
  let fechaSaldo: LocalDateString | undefined

  for (let rowIdx = 0; rowIdx < dataRows.length; rowIdx++) {
    const row = dataRows[rowIdx]
    const fechaStr = String(row[colFecha] ?? '').trim()
    const importeStr = String(row[colImporte] ?? '').trim()
    const concepto = String(row[colDesc] ?? '').trim()

    if (!fechaStr || !importeStr || !concepto) continue

    const fecha = parseFechaCaixaBank(fechaStr)
    if (!fecha) continue

    const importe = parseImporte(importeStr)
    if (isNaN(importe)) continue

    const hash = hashMovimiento(fecha, importe, concepto)
    const esNuevo = !opts.hashesExistentes.has(hash)

    const categoriaBanco = colCategoria >= 0
      ? String(row[colCategoria] ?? '').trim()
      : undefined
    const subcategoriaBanco = colSubcat >= 0
      ? String(row[colSubcat] ?? '').trim()
      : undefined

    // Saldo más reciente = fila con índice menor (extracto descendente)
    if (colSaldo >= 0 && rowIdx === 0) {
      const saldoStr = String(row[colSaldo] ?? '').trim()
      const parsedSaldo = parseImporte(saldoStr)
      if (!isNaN(parsedSaldo)) {
        saldoDetectado = parsedSaldo
        fechaSaldo = fecha
      }
    }

    movimientos.push({
      fecha,
      concepto,
      importe,
      categoriaBanco: categoriaBanco || undefined,
      subcategoriaBanco: subcategoriaBanco || undefined,
      hash,
      esNuevo,
    })
  }

  // Detecta candidatas a nómina: ingresos > 500€ agrupados por concepto
  const ingresosGrandes = movimientos.filter((m) => m.importe >= 500)
  const porConcepto: Record<string, MovimientoImportado[]> = {}
  for (const m of ingresosGrandes) {
    const key = m.concepto.toLowerCase().trim()
    if (!porConcepto[key]) porConcepto[key] = []
    porConcepto[key].push(m)
  }

  // Candidatas = conceptos que aparecen >= 2 veces o tienen importe > 1000
  const nominasCandidatas: NominaCandidata[] = Object.entries(porConcepto)
    .filter(([, ms]) => ms.length >= 2 || ms.some((m) => m.importe > 1000))
    .map(([, ms]) => ({
      concepto: ms[0].concepto,
      fechas: ms.map((m) => m.fecha).sort(),
      importeMax: Math.max(...ms.map((m) => m.importe)),
      seleccionada: ms.some((m) => m.importe > 1000),
    }))
    .sort((a, b) => b.importeMax - a.importeMax)

  return {
    nuevos: movimientos.filter((m) => m.esNuevo),
    duplicados: movimientos.filter((m) => !m.esNuevo),
    saldoDetectado,
    fechaSaldo,
    nominasCandidatas,
  }
}
