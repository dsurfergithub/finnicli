import type { RunwayInfo } from '@/types'
import { formatFechaLarga } from '@/lib/dates'
import styles from './RunwayCard.module.css'

function formatEuro(n: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
}

interface Props {
  runway: RunwayInfo
}

export function RunwayCard({ runway }: Props) {
  const { diasRestantes, fechaAgotamiento, gastoDiarioMedio, saldoActual } = runway
  const isWarn = diasRestantes > 10 && diasRestantes <= 30
  const isDanger = diasRestantes <= 10

  return (
    <div className={[styles.card, isDanger ? styles.danger : isWarn ? styles.warn : 'ok'].join(' ')} style={!isDanger && !isWarn ? { background: 'var(--success-soft)', borderColor: 'rgba(74,222,128,0.3)' } : {}}>
      <div className={styles.row}>
        <div>
          <p className={styles.label}>Saldo actual</p>
          <p className={styles.saldo} data-mono>{formatEuro(saldoActual)}</p>
        </div>
        <div className={styles.right}>
          <p className={styles.label}>Gasto diario</p>
          <p className={styles.daily} data-mono>{formatEuro(gastoDiarioMedio)}/día</p>
        </div>
      </div>

      {fechaAgotamiento ? (
        <p className={styles.runway}>
          A este ritmo el saldo llega hasta el{' '}
          <strong>{formatFechaLarga(fechaAgotamiento)}</strong>
          {' '}({diasRestantes} días)
        </p>
      ) : (
        <p className={styles.runway}>Runway calculando...</p>
      )}
    </div>
  )
}
