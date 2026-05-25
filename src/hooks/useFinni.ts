import { useMemo } from 'react'
import { useStore } from '@/store/store'
import {
  getMesesEfectivos, getMesParaFecha, getMesReciente,
  getMovimientosMes, calcularSaldo, calcularRunway,
} from '@/lib/finmes'
import type { CategoriaStats, MesFinanciero, PresupuestoMes, CategoriaId } from '@/types'

// ── Meses efectivos ───────────────────────────────────────────────────────

export function useMeses(): MesFinanciero[] {
  const mesesPersonalizados = useStore((s) => s.mesesPersonalizados)
  const nominasAncla = useStore((s) => s.nominasAncla)
  return useMemo(
    () => getMesesEfectivos(mesesPersonalizados, nominasAncla),
    [mesesPersonalizados, nominasAncla],
  )
}

// ── Mes seleccionado actual ───────────────────────────────────────────────

export function useMesActual(): MesFinanciero | null {
  const meses = useMeses()
  const clave = useStore((s) => s.mesSeleccionado)
  return useMemo(() => {
    if (!clave) return getMesReciente(meses)
    return meses.find((m) => m.clave === clave) ?? getMesReciente(meses)
  }, [meses, clave])
}

// ── Movimientos del mes ───────────────────────────────────────────────────

export function useMovimientosMes(mes: MesFinanciero | null) {
  const movimientos = useStore((s) => s.movimientos)
  return useMemo(
    () => mes ? getMovimientosMes(movimientos, mes) : [],
    [movimientos, mes],
  )
}

// ── Saldo calculado dinámicamente ────────────────────────────────────────

export function useSaldoCalculado(): number {
  const movimientos = useStore((s) => s.movimientos)
  const cuenta = useStore((s) => s.cuenta)
  return useMemo(
    () => calcularSaldo(cuenta.saldoActual, cuenta.fechaSaldo, movimientos),
    [movimientos, cuenta],
  )
}

// ── Stats por categoría de un mes ────────────────────────────────────────

export function useCategoriaStats(mes: MesFinanciero | null): CategoriaStats[] {
  const categorias = useStore((s) => s.categorias)
  const movs = useMovimientosMes(mes)

  return useMemo(() => {
    const gastos = movs.filter((m) => m.importe < 0)
    const totalAbs = Math.abs(gastos.reduce((acc, m) => acc + m.importe, 0))

    const byCat = new Map<CategoriaId, number>()
    for (const m of gastos) {
      byCat.set(m.categoria, (byCat.get(m.categoria) ?? 0) + Math.abs(m.importe))
    }

    return categorias
      .filter((c) => byCat.has(c.id))
      .map((cat) => ({
        categoria: cat,
        total: byCat.get(cat.id) ?? 0,
        porcentaje: totalAbs > 0 ? ((byCat.get(cat.id) ?? 0) / totalAbs) * 100 : 0,
        movimientos: gastos.filter((m) => m.categoria === cat.id),
      }))
      .sort((a, b) => b.total - a.total)
  }, [categorias, movs])
}

// ── Presupuesto fusionado (template + override) ───────────────────────────

export function usePresupuestoMes(mes: MesFinanciero | null): PresupuestoMes[] {
  const categorias = useStore((s) => s.categorias)
  const template = useStore((s) => s.budgetTemplate)
  const overrides = useStore((s) => s.budgetOverrides)
  const movs = useMovimientosMes(mes)

  return useMemo(() => {
    if (!mes) return []
    const mesOverrides = overrides[mes.clave] ?? {}
    const gastos = movs.filter((m) => m.importe < 0)

    const catIds = new Set([
      ...Object.keys(template),
      ...Object.keys(mesOverrides),
    ]) as Set<CategoriaId>

    return [...catIds].map((catId) => {
      const tope = mesOverrides[catId] ?? template[catId] ?? 0
      const gastado = Math.abs(
        gastos.filter((m) => m.categoria === catId).reduce((acc, m) => acc + m.importe, 0)
      )
      return {
        catId,
        tope,
        gastado,
        porcentaje: tope > 0 ? Math.min((gastado / tope) * 100, 100) : 0,
        esOverride: catId in mesOverrides,
      }
    }).sort((a, b) => b.gastado - a.gastado)
  }, [categorias, template, overrides, mes, movs])
}

// ── Runway ────────────────────────────────────────────────────────────────

export function useRunway(mes: MesFinanciero | null) {
  const saldo = useSaldoCalculado()
  const movs = useMovimientosMes(mes)
  return useMemo(
    () => mes ? calcularRunway(saldo, movs, mes) : null,
    [saldo, movs, mes],
  )
}

// ── Mes para una fecha ─────────────────────────────────────────────────────

export function useMesParaFecha(fecha: string): MesFinanciero | undefined {
  const meses = useMeses()
  return useMemo(() => getMesParaFecha(fecha, meses), [fecha, meses])
}
