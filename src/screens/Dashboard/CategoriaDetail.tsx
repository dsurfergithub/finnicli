import type { CategoriaStats, MesFinanciero } from '@/types'
import { Sheet } from '@/components/ui/Sheet'
import { LucideIcon } from '@/components/ui/IconPicker'
import { formatFechaCorta } from '@/lib/dates'
import styles from './CategoriaDetail.module.css'

function formatEuro(n: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n)
}

interface Props {
  stat: CategoriaStats | null
  mes: MesFinanciero | null
  onClose: () => void
}

export function CategoriaDetail({ stat, mes, onClose }: Props) {
  if (!stat) return null

  const movs = [...stat.movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha))

  return (
    <Sheet open={!!stat} onClose={onClose} title={stat.categoria.nombre}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div
            className={styles.iconWrap}
            style={{ background: stat.categoria.color + '22', color: stat.categoria.color }}
          >
            <LucideIcon name={stat.categoria.icono ?? 'circle'} size={24} />
          </div>
          <div>
            <p className={styles.label}>Total {mes?.nombre.toLowerCase()}</p>
            <p className={styles.total} data-mono>{formatEuro(stat.total)}</p>
          </div>
        </div>

        <div className={styles.list}>
          {movs.map((m) => (
            <div key={m.id} className={styles.item}>
              <div className={styles.itemInfo}>
                <p className={styles.concepto}>{m.concepto}</p>
                <p className={styles.fecha} data-mono>{formatFechaCorta(m.fecha)}</p>
              </div>
              <span className={styles.importe} data-mono>
                {formatEuro(Math.abs(m.importe))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
