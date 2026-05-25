import { TrendingUp, TrendingDown } from 'lucide-react'
import type { MesFinanciero } from '@/types'
import { useMovimientosMes } from '@/hooks/useFinni'
import styles from './SaldoCard.module.css'

function formatEuro(n: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(n)
}

interface Props {
  saldo: number
  mes: MesFinanciero | null
}

export function SaldoCard({ saldo, mes }: Props) {
  const movs = useMovimientosMes(mes)
  const ingresos = movs.filter((m) => m.importe > 0).reduce((a, m) => a + m.importe, 0)
  const gastos = Math.abs(movs.filter((m) => m.importe < 0).reduce((a, m) => a + m.importe, 0))

  return (
    <div className={styles.card}>
      <p className={styles.label}>Saldo actual</p>
      <p className={[styles.saldo, saldo < 0 ? styles.negativo : ''].join(' ')} data-mono>
        {formatEuro(saldo)}
      </p>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <TrendingUp size={14} className={styles.iconIngreso} />
          <span className={styles.statLabel}>Ingresos</span>
          <span className={[styles.statVal, styles.ingreso].join(' ')} data-mono>
            +{formatEuro(ingresos)}
          </span>
        </div>
        <div className={styles.divider} />
        <div className={styles.stat}>
          <TrendingDown size={14} className={styles.iconGasto} />
          <span className={styles.statLabel}>Gastos</span>
          <span className={[styles.statVal, styles.gasto].join(' ')} data-mono>
            -{formatEuro(gastos)}
          </span>
        </div>
      </div>
    </div>
  )
}
