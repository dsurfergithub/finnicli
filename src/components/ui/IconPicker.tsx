import { useState } from 'react'
import * as Icons from 'lucide-react'
import styles from './IconPicker.module.css'

// 40 iconos curados para categorías financieras
const ICONOS = [
  'shopping-cart', 'car', 'home', 'heart-pulse', 'gamepad-2',
  'utensils', 'shirt', 'monitor', 'book-open', 'plane',
  'repeat', 'wallet', 'trending-up', 'circle-dashed', 'coffee',
  'music', 'dumbbell', 'baby', 'paw-print', 'gift',
  'wrench', 'zap', 'bus', 'train', 'bike',
  'shopping-bag', 'pill', 'graduation-cap', 'briefcase', 'banknote',
  'piggy-bank', 'landmark', 'credit-card', 'receipt', 'fuel',
  'wifi', 'smartphone', 'tv', 'camera', 'headphones',
]

function kebabToPascal(s: string): string {
  return s.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase())
}

function LucideIcon({ name, size = 20 }: { name: string; size?: number }) {
  const pascal = kebabToPascal(name)
  const Icon = (Icons as unknown as Record<string, React.FC<{ size?: number }>>)[pascal]
  if (!Icon) return <Icons.Circle size={size} />
  return <Icon size={size} />
}

interface Props {
  value?: string
  onChange: (icon: string) => void
}

export function IconPicker({ value, onChange }: Props) {
  const [search, setSearch] = useState('')

  const filtered = ICONOS.filter((i) =>
    i.includes(search.toLowerCase().trim())
  )

  return (
    <div className={styles.wrapper}>
      <input
        className={styles.search}
        placeholder="Buscar icono..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className={styles.grid}>
        {filtered.map((icon) => (
          <button
            key={icon}
            className={[styles.iconBtn, value === icon ? styles.selected : ''].join(' ')}
            onClick={() => onChange(icon)}
            title={icon}
            type="button"
          >
            <LucideIcon name={icon} />
          </button>
        ))}
      </div>
    </div>
  )
}

export { LucideIcon, ICONOS }
