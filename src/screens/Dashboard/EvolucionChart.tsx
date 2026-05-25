import { useMemo } from 'react'
import { useStore } from '@/store/store'
import { getMesesEfectivos, getMovimientosMes } from '@/lib/finmes'
import styles from './EvolucionChart.module.css'

function formatEuroK(n: number): string {
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}k€`
  return `${Math.round(n)}€`
}

export function EvolucionChart() {
  const movimientos = useStore((s) => s.movimientos)
  const mesesP = useStore((s) => s.mesesPersonalizados)
  const nominas = useStore((s) => s.nominasAncla)
  const budgetTemplate = useStore((s) => s.budgetTemplate)
  const budgetOverrides = useStore((s) => s.budgetOverrides)

  const data = useMemo(() => {
    const meses = getMesesEfectivos(mesesP, nominas).slice(-6)
    return meses.map((mes) => {
      const movs = getMovimientosMes(movimientos, mes)
      const real = Math.abs(movs.filter((m) => m.importe < 0).reduce((a, m) => a + m.importe, 0))
      const overrides = budgetOverrides[mes.clave] ?? {}
      const topes = { ...budgetTemplate, ...overrides }
      const previsto = Object.values(topes).reduce((a, v) => a + v, 0)
      return { mes, real, previsto }
    })
  }, [movimientos, mesesP, nominas, budgetTemplate, budgetOverrides])

  if (data.length === 0) return null

  const maxVal = Math.max(...data.flatMap((d) => [d.real, d.previsto]), 1)

  return (
    <div className={styles.card}>
      <h3 className={styles.title}>Evolución últimos 6 meses</h3>
      <div className={styles.chart}>
        {data.map(({ mes, real, previsto }) => (
          <div key={mes.clave} className={styles.group}>
            <div className={styles.bars}>
              {previsto > 0 && (
                <div
                  className={styles.barPrevisto}
                  style={{ height: `${(previsto / maxVal) * 100}%` }}
                  title={`Previsto: ${formatEuroK(previsto)}`}
                />
              )}
              <div
                className={[styles.barReal, real > previsto && previsto > 0 ? styles.barOver : ''].join(' ')}
                style={{ height: `${(real / maxVal) * 100}%` }}
                title={`Real: ${formatEuroK(real)}`}
              />
            </div>
            <span className={styles.label}>{mes.clave.slice(5)}</span>
          </div>
        ))}
      </div>
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={styles.dotPrevisto} /> Previsto
        </span>
        <span className={styles.legendItem}>
          <span className={styles.dotReal} /> Real
        </span>
      </div>
    </div>
  )
}
