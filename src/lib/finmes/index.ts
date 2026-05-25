import type {
  MesFinanciero, NominaAncla, Movimiento, MesClave, MesId,
} from '@/types'
import {
  toLocalDateString, addDays, subtractDays,
  nombreMesQueMansCubre, claveMesQueMansCubre,
} from '@/lib/dates'
import { v4 as uuid } from 'uuid'

// Deriva meses financieros a partir de nóminas ancla
export function derivarMesesDeNominas(
  nominas: NominaAncla[],
): MesFinanciero[] {
  if (nominas.length === 0) return []

  const sorted = [...nominas].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const meses: MesFinanciero[] = []

  for (let i = 0; i < sorted.length; i++) {
    const inicio = sorted[i].fecha
    const fin = i < sorted.length - 1
      ? subtractDays(sorted[i + 1].fecha, 1)
      : addDays(sorted[i].fecha, 29) // estimado para el último mes

    const nombre = nombreMesQueMansCubre(inicio, fin)
    const clave = claveMesQueMansCubre(inicio, fin) as MesClave

    meses.push({
      id: `mes-${inicio}` as MesId,
      nombre,
      clave,
      inicio,
      fin,
      esEstimado: i === sorted.length - 1,
    })
  }

  return meses
}

// Fuente de verdad: mesesPersonalizados > derivados de nóminas
export function getMesesEfectivos(
  mesesPersonalizados: MesFinanciero[],
  nominasAncla: NominaAncla[],
): MesFinanciero[] {
  if (mesesPersonalizados.length > 0) return mesesPersonalizados
  return derivarMesesDeNominas(nominasAncla)
}

// Mes al que pertenece una fecha
export function getMesParaFecha(
  fecha: string,
  meses: MesFinanciero[],
): MesFinanciero | undefined {
  return meses.find((m) => fecha >= m.inicio && fecha <= m.fin)
}

// Mes más reciente
export function getMesReciente(meses: MesFinanciero[]): MesFinanciero | null {
  if (meses.length === 0) return null
  return meses.reduce((prev, cur) =>
    cur.inicio > prev.inicio ? cur : prev
  )
}

// Movimientos de un mes
export function getMovimientosMes(
  movimientos: Movimiento[],
  mes: MesFinanciero,
): Movimiento[] {
  return movimientos.filter(
    (m) => m.fecha >= mes.inicio && m.fecha <= mes.fin
  )
}

// Crea un mes futuro con fechas sugeridas a partir del último mes
export function crearMesFuturo(
  ultimoMes: MesFinanciero,
): MesFinanciero {
  const inicio = addDays(ultimoMes.fin, 1)
  const fin = addDays(inicio, 29)
  const nombre = nombreMesQueMansCubre(inicio, fin)
  const clave = claveMesQueMansCubre(inicio, fin) as MesClave

  return {
    id: uuid() as MesId,
    nombre,
    clave,
    inicio,
    fin,
    esEstimado: true,
  }
}

// Asegura que los meses no se solapan
export function resolveOverlaps(meses: MesFinanciero[]): MesFinanciero[] {
  const sorted = [...meses].sort((a, b) => a.inicio.localeCompare(b.inicio))
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].fin >= sorted[i + 1].inicio) {
      sorted[i] = {
        ...sorted[i],
        fin: subtractDays(sorted[i + 1].inicio, 1),
      }
    }
  }
  return sorted
}

// Calcula el saldo calculado dinámicamente
export function calcularSaldo(
  saldoActual: number | undefined,
  fechaSaldo: string | undefined,
  movimientos: Movimiento[],
): number {
  if (saldoActual === undefined || fechaSaldo === undefined) {
    return movimientos.reduce((acc, m) => acc + m.importe, 0)
  }
  const movPost = movimientos.filter((m) => m.fecha > fechaSaldo)
  return saldoActual + movPost.reduce((acc, m) => acc + m.importe, 0)
}

// Calcula runway
export function calcularRunway(
  saldo: number,
  movimientosMes: Movimiento[],
  mes: MesFinanciero,
): import('@/types').RunwayInfo {
  const gastos = movimientosMes.filter((m) => m.importe < 0)
  const totalGastos = Math.abs(gastos.reduce((acc, m) => acc + m.importe, 0))

  const hoy = toLocalDateString(new Date())
  const diaDelMes = Math.max(
    1,
    Math.round(
      (new Date(hoy).getTime() - new Date(mes.inicio).getTime()) / 86_400_000
    ) + 1,
  )

  const gastoDiarioMedio = diaDelMes > 0 ? totalGastos / diaDelMes : 0

  if (gastoDiarioMedio <= 0) {
    return { diasRestantes: Infinity, fechaAgotamiento: null, gastoDiarioMedio: 0, saldoActual: saldo }
  }

  const diasRestantes = Math.floor(saldo / gastoDiarioMedio)
  let fechaAgotamiento: import('@/types').LocalDateString | null = null

  if (diasRestantes < 365 && diasRestantes >= 0) {
    fechaAgotamiento = addDays(hoy, diasRestantes)
  }

  return { diasRestantes, fechaAgotamiento, gastoDiarioMedio, saldoActual: saldo }
}
