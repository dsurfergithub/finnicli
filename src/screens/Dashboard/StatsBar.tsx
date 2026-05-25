import type { MesFinanciero } from '@/types'
import { useMovimientosMes, usePresupuestoMes } from '@/hooks/useFinni'
import styles from './StatsBar.module.css'

function formatEuro(n: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
}

interface Props {
  mes: MesFinanciero | null
}

export function StatsBar({ mes }: Props) {
  const movs = useMovimientosMes(mes)
  const presupuesto = usePresupuestoMes(mes)

  const gastoTotal = Math.abs(movs.filter((m) => m.importe < 0).reduce((a, m) => a + m.importe, 0))
  const topeTotal = presupuesto.reduce((a, p) => a + p.tope, 0)
  const pct = topeTotal > 0 ? Math.min((gastoTotal / topeTotal) * 100, 100) : 0

  if (topeTotal === 0) return null

  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <span className={styles.label}>Presupuesto del mes</span>
        <span className={styles.values} data-mono>
          <span className={pct > 90 ? styles.danger : ''}>{formatEuro(gastoTotal)}</span>
          {' / '}
          <span className={styles.muted}>{formatEuro(topeTotal)}</span>
        </span>
      </div>
      <div className={styles.track}>
        <div
          className={[styles.fill, pct > 90 ? styles.fillDanger : pct > 70 ? styles.fillWarn : ''].join(' ')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className={styles.hint}>{pct.toFixed(0)}% del presupuesto usado</p>
    </div>
  )
}
