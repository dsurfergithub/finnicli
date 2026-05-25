import type { CategoriaStats } from '@/types'
import { LucideIcon } from '@/components/ui/IconPicker'
import styles from './CategoriasBars.module.css'

function formatEuro(n: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
}

interface Props {
  stats: CategoriaStats[]
  onCatClick: (stat: CategoriaStats) => void
  donut?: boolean
}

export function CategoriasBars({ stats, onCatClick, donut = false }: Props) {
  if (stats.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Sin gastos este mes</p>
      </div>
    )
  }

  if (donut) return <DonutChart stats={stats} onCatClick={onCatClick} />

  return (
    <div className={styles.list}>
      {stats.slice(0, 8).map((s) => (
        <button key={s.categoria.id} className={styles.row} onClick={() => onCatClick(s)}>
          <div className={styles.iconWrap} style={{ background: s.categoria.color + '22', color: s.categoria.color }}>
            <LucideIcon name={s.categoria.icono ?? 'circle'} size={16} />
          </div>
          <div className={styles.info}>
            <div className={styles.nameRow}>
              <span className={styles.name}>{s.categoria.nombre}</span>
              <span className={styles.amount} data-mono>{formatEuro(s.total)}</span>
            </div>
            <div className={styles.track}>
              <div
                className={styles.fill}
                style={{ width: `${s.porcentaje}%`, background: s.categoria.color }}
              />
            </div>
          </div>
          <span className={styles.pct}>{s.porcentaje.toFixed(0)}%</span>
        </button>
      ))}
    </div>
  )
}

function DonutChart({ stats, onCatClick }: { stats: CategoriaStats[]; onCatClick: (s: CategoriaStats) => void }) {
  const SIZE = 200
  const R = 80
  const CX = SIZE / 2
  const CY = SIZE / 2
  const total = stats.reduce((a, s) => a + s.total, 0)

  let startAngle = -Math.PI / 2
  const slices = stats.slice(0, 6).map((s) => {
    const angle = (s.total / total) * 2 * Math.PI
    const x1 = CX + R * Math.cos(startAngle)
    const y1 = CY + R * Math.sin(startAngle)
    const endAngle = startAngle + angle
    const x2 = CX + R * Math.cos(endAngle)
    const y2 = CY + R * Math.sin(endAngle)
    const largeArc = angle > Math.PI ? 1 : 0
    const innerR = 50
    const xi1 = CX + innerR * Math.cos(startAngle)
    const yi1 = CY + innerR * Math.sin(startAngle)
    const xi2 = CX + innerR * Math.cos(endAngle)
    const yi2 = CY + innerR * Math.sin(endAngle)
    const d = `M ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2} L ${xi2} ${yi2} A ${innerR} ${innerR} 0 ${largeArc} 0 ${xi1} ${yi1} Z`
    startAngle = endAngle
    return { ...s, d }
  })

  return (
    <div className={styles.donutWrap}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {slices.map((s) => (
          <path
            key={s.categoria.id}
            d={s.d}
            fill={s.categoria.color}
            opacity={0.85}
            onClick={() => onCatClick(s)}
            className={styles.slice}
          />
        ))}
      </svg>
      <div className={styles.donutLegend}>
        {slices.map((s) => (
          <button key={s.categoria.id} className={styles.legendRow} onClick={() => onCatClick(s)}>
            <span className={styles.dot} style={{ background: s.categoria.color }} />
            <span className={styles.legendName}>{s.categoria.nombre}</span>
            <span className={styles.legendPct} data-mono>{s.porcentaje.toFixed(0)}%</span>
          </button>
        ))}
      </div>
    </div>
  )
}
