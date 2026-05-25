import type { LocalDateString } from '@/types'

// Siempre fecha local — NUNCA toISOString() que da UTC

export function toLocalDateString(date: Date): LocalDateString {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}` as LocalDateString
}

export function today(): LocalDateString {
  return toLocalDateString(new Date())
}

export function parseLocalDate(s: LocalDateString | string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(date: LocalDateString, n: number): LocalDateString {
  const d = parseLocalDate(date)
  d.setDate(d.getDate() + n)
  return toLocalDateString(d)
}

export function subtractDays(date: LocalDateString, n: number): LocalDateString {
  return addDays(date, -n)
}

export function isBefore(a: LocalDateString, b: LocalDateString): boolean {
  return a < b
}

export function isAfter(a: LocalDateString, b: LocalDateString): boolean {
  return a > b
}

export function isBetween(
  date: LocalDateString,
  start: LocalDateString,
  end: LocalDateString,
): boolean {
  return date >= start && date <= end
}

export function diffDays(a: LocalDateString, b: LocalDateString): number {
  return Math.round(
    (parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / 86_400_000
  )
}

// 'febrero 2026' — todo en minúscula como pide el spec
const MESES_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

export function formatMesAnyo(date: LocalDateString | Date): string {
  const d = date instanceof Date ? date : parseLocalDate(date as LocalDateString)
  return `${MESES_ES[d.getMonth()]} ${d.getFullYear()}`
}

export function formatFechaCorta(date: LocalDateString): string {
  const d = parseLocalDate(date)
  const dia = String(d.getDate()).padStart(2, '0')
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}/${d.getFullYear()}`
}

export function formatFechaLarga(date: LocalDateString): string {
  const d = parseLocalDate(date)
  return `${d.getDate()} ${MESES_ES[d.getMonth()]} ${d.getFullYear()}`
}

// Nombre del mes que más días cubre un rango
export function nombreMesQueMansCubre(
  inicio: LocalDateString,
  fin: LocalDateString,
): string {
  const d = parseLocalDate(inicio)
  const fEnd = parseLocalDate(fin)
  const counts: Record<string, number> = {}

  while (d <= fEnd) {
    const key = `${d.getFullYear()}-${d.getMonth()}`
    counts[key] = (counts[key] ?? 0) + 1
    d.setDate(d.getDate() + 1)
  }

  const [best] = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const [y, m] = best[0].split('-').map(Number)
  const nombre = `${MESES_ES[m]} ${y}`
  // Capitaliza primera letra para guardarlo, aunque la UI lo muestra en minúscula
  return nombre.charAt(0).toUpperCase() + nombre.slice(1)
}

// Devuelve la clave YYYY-MM del mes que más días cubre
export function claveMesQueMansCubre(
  inicio: LocalDateString,
  fin: LocalDateString,
): string {
  const d = parseLocalDate(inicio)
  const fEnd = parseLocalDate(fin)
  const counts: Record<string, number> = {}

  while (d <= fEnd) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    counts[key] = (counts[key] ?? 0) + 1
    d.setDate(d.getDate() + 1)
  }

  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
}
