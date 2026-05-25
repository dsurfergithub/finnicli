import { useStore } from '@/store/store'
import { LucideIcon } from '@/components/ui/IconPicker'
import { formatFechaCorta } from '@/lib/dates'
import type { Movimiento } from '@/types'
import styles from './MovimientoItem.module.css'

function formatEuro(n: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Math.abs(n))
}

interface Props {
  movimiento: Movimiento
  selecting: boolean
  selected: boolean
  onSelect: () => void
  onTap: () => void
}

export function MovimientoItem({ movimiento: m, selecting, selected, onSelect, onTap }: Props) {
  const categorias = useStore((s) => s.categorias)
  const cat = categorias.find((c) => c.id === m.categoria)
  const esIngreso = m.importe > 0

  const handleClick = () => selecting ? onSelect() : onTap()

  return (
    <button
      className={[styles.item, selected ? styles.selected : ''].join(' ')}
      onClick={handleClick}
    >
      {selecting && (
        <div className={[styles.checkbox, selected ? styles.checked : ''].join(' ')} />
      )}

      <div
        className={styles.icon}
        style={{
          background: cat ? cat.color + '22' : 'var(--surface-elevated)',
          color: cat?.color ?? 'var(--muted)',
        }}
      >
        <LucideIcon name={cat?.icono ?? 'circle-dashed'} size={16} />
      </div>

      <div className={styles.info}>
        <p className={styles.concepto}>{m.concepto}</p>
        <div className={styles.meta}>
          <span className={styles.cat}>{cat?.nombre ?? 'Sin clasificar'}</span>
          {m.tags?.length ? <span className={styles.tags}>{m.tags.join(', ')}</span> : null}
        </div>
      </div>

      <div className={styles.right}>
        <span
          className={[styles.importe, esIngreso ? styles.ingreso : styles.gasto].join(' ')}
          data-mono
        >
          {esIngreso ? '+' : '-'}{formatEuro(m.importe)}
        </span>
        <span className={styles.fecha} data-mono>{formatFechaCorta(m.fecha)}</span>
      </div>
    </button>
  )
}
