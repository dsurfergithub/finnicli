import { useState, useRef } from 'react'
import { Upload, CheckCircle, AlertCircle } from 'lucide-react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/store/store'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { parseExcelCaixaBank, colorParaCategoria, slugCategoria } from '@/lib/excel/parser'
import type {
  ImportPreview, NominaCandidata, Movimiento, NominaAncla,
  MovimientoId, MovimientoHash, CategoriaId, NominaId,
} from '@/types'
import { playSuccess, playError } from '@/lib/audio'
import { derivarMesesDeNominas } from '@/lib/finmes'
import styles from './ImporterWizard.module.css'

function formatEuro(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

interface Props {
  open: boolean
  onClose: () => void
}

type Step = 'upload' | 'preview' | 'nominas' | 'done'

export function ImporterWizard({ open, onClose }: Props) {
  const addMovimientos = useStore((s) => s.addMovimientos)
  const addCategoria = useStore((s) => s.addCategoria)
  const categorias = useStore((s) => s.categorias)
  const movimientos = useStore((s) => s.movimientos)
  const setCuenta = useStore((s) => s.setCuenta)
  const setNominasAncla = useStore((s) => s.setNominasAncla)
  const nominasAncla = useStore((s) => s.nominasAncla)
  const setMesesPersonalizados = useStore((s) => s.setMesesPersonalizados)
  const setMesSeleccionado = useStore((s) => s.setMesSeleccionado)

  const [step, setStep] = useState<Step>('upload')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [nominas, setNominas] = useState<NominaCandidata[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    setStep('upload')
    setPreview(null)
    setNominas([])
    setError(null)
  }

  const handleClose = () => { reset(); onClose() }

  const handleFile = async (file: File) => {
    setLoading(true)
    setError(null)
    try {
      const hashes = new Set(movimientos.map((m) => m.hash as string))
      const result = await parseExcelCaixaBank(file, { hashesExistentes: hashes })
      setPreview(result)
      setNominas(result.nominasCandidatas)
      setStep('preview')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al procesar el archivo')
      playError()
    } finally {
      setLoading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleImport = () => {
    if (!preview) return

    // Asegura categorías del banco
    const catMap: Record<string, CategoriaId> = {}
    const catNames = [...new Set(preview.nuevos.map((m) => m.categoriaBanco).filter(Boolean))]
    for (const nombre of catNames) {
      if (!nombre) continue
      const id = slugCategoria(nombre)
      catMap[nombre] = id
      if (!categorias.find((c) => c.id === id)) {
        addCategoria({
          id,
          nombre,
          color: colorParaCategoria(nombre),
          tipo: 'ambos',
        })
      }
    }

    // Convierte e importa movimientos
    const nuevos: Movimiento[] = preview.nuevos.map((m) => ({
      id: uuid() as MovimientoId,
      fecha: m.fecha,
      importe: m.importe,
      concepto: m.concepto,
      categoria: (m.categoriaBanco ? catMap[m.categoriaBanco] : 'sin-clasificar') as CategoriaId,
      subcategoria: m.subcategoriaBanco,
      tipo: m.importe >= 0 ? 'ingreso' : 'gasto',
      fuente: 'import:caixabank',
      hash: m.hash as MovimientoHash,
    }))

    addMovimientos(nuevos)

    if (preview.saldoDetectado !== undefined && preview.fechaSaldo) {
      setCuenta({ saldoActual: preview.saldoDetectado, fechaSaldo: preview.fechaSaldo, banco: 'CaixaBank' })
    }

    if (nominas.length > 0 && step === 'preview') {
      setStep('nominas')
    } else {
      finalize()
    }
  }

  const finalize = () => {
    // Procesa nóminas seleccionadas
    const selectedNominas = nominas.filter((n) => n.seleccionada)
    if (selectedNominas.length > 0) {
      const allNominas: NominaAncla[] = []
      for (const n of selectedNominas) {
        for (const fecha of n.fechas) {
          allNominas.push({
            id: uuid() as NominaId,
            fecha,
            importe: n.importeMax,
            concepto: n.concepto,
          })
        }
      }
      // Mezcla con las nóminas existentes
      const combined = [...nominasAncla, ...allNominas]
        .filter((n, i, arr) => arr.findIndex((x) => x.fecha === n.fecha) === i)
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
      setNominasAncla(combined)

      // Deriva meses
      const meses = derivarMesesDeNominas(combined)
      if (meses.length > 0) {
        setMesesPersonalizados([])
        const ultimo = meses[meses.length - 1]
        setMesSeleccionado(ultimo.clave)
      }
    }

    playSuccess()
    setStep('done')
  }

  return (
    <Sheet open={open} onClose={handleClose} title="Importar extracto" size={step === 'done' ? 'default' : 'default'}>
      {step === 'upload' && (
        <div className={styles.upload}>
          <div
            className={styles.dropzone}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={32} className={styles.uploadIcon} />
            <p className={styles.uploadText}>Arrastra tu extracto aquí</p>
            <p className={styles.uploadHint}>o toca para seleccionar</p>
            <p className={styles.uploadHint}>Formato: Excel de CaixaBank (.xlsx / .xls)</p>
          </div>
          {error && (
            <div className={styles.error}>
              <AlertCircle size={16} />
              {error}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <Button variant="primary" fullWidth loading={loading} onClick={() => fileRef.current?.click()}>
            Seleccionar archivo
          </Button>
        </div>
      )}

      {step === 'preview' && preview && (
        <div className={styles.preview}>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statNum} style={{ color: 'var(--success)' }}>
                {preview.nuevos.length}
              </span>
              <span className={styles.statLabel}>Movimientos nuevos</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statNum} style={{ color: 'var(--muted)' }}>
                {preview.duplicados.length}
              </span>
              <span className={styles.statLabel}>Duplicados (ignorados)</span>
            </div>
            {preview.saldoDetectado !== undefined && (
              <div className={styles.stat}>
                <span className={styles.statNum} data-mono>{formatEuro(preview.saldoDetectado)}</span>
                <span className={styles.statLabel}>Saldo detectado</span>
              </div>
            )}
          </div>

          <div className={styles.previewList}>
            {preview.nuevos.slice(0, 5).map((m, i) => (
              <div key={i} className={styles.previewItem}>
                <span className={styles.previewConcepto}>{m.concepto}</span>
                <span className={[styles.previewImporte, m.importe >= 0 ? styles.ing : styles.gas].join(' ')} data-mono>
                  {formatEuro(m.importe)}
                </span>
              </div>
            ))}
            {preview.nuevos.length > 5 && (
              <p className={styles.moreHint}>y {preview.nuevos.length - 5} más...</p>
            )}
          </div>

          <Button variant="primary" fullWidth onClick={handleImport}>
            {nominas.length > 0 ? 'Importar y configurar nóminas →' : 'Importar'}
          </Button>
        </div>
      )}

      {step === 'nominas' && (
        <div className={styles.nominasStep}>
          <p className={styles.nominasHint}>
            Selecciona los ingresos que son nóminas. Se usarán para calcular tus meses financieros.
          </p>
          <div className={styles.nominasList}>
            {nominas.map((n, i) => (
              <button
                key={i}
                className={[styles.nominaItem, n.seleccionada ? styles.nominaSelected : ''].join(' ')}
                onClick={() => setNominas((prev) => prev.map((x, j) => j === i ? { ...x, seleccionada: !x.seleccionada } : x))}
              >
                <div className={styles.nominaCheck}>{n.seleccionada ? '✓' : ''}</div>
                <div className={styles.nominaInfo}>
                  <p className={styles.nominaConcepto}>{n.concepto}</p>
                  <p className={styles.nominaMeta} data-mono>
                    {n.fechas.length} cobros · máx {formatEuro(n.importeMax)}
                  </p>
                </div>
              </button>
            ))}
          </div>
          <Button variant="primary" fullWidth onClick={finalize}>
            Confirmar y finalizar
          </Button>
        </div>
      )}

      {step === 'done' && (
        <div className={styles.done}>
          <CheckCircle size={48} className={styles.doneIcon} />
          <h3 className={styles.doneTitle}>¡Importación completada!</h3>
          <p className={styles.doneText}>
            {preview?.nuevos.length ?? 0} movimientos importados correctamente.
          </p>
          <Button variant="primary" fullWidth onClick={handleClose}>
            Ver mi dashboard
          </Button>
        </div>
      )}
    </Sheet>
  )
}
