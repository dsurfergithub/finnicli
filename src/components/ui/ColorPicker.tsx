import styles from './ColorPicker.module.css'

const COLORES = [
  '#4ade80', '#86efac', '#34d399', '#2dd4bf', '#38bdf8',
  '#67e8f9', '#818cf8', '#a78bfa', '#c084fc', '#e879f9',
  '#f472b6', '#fb7185', '#f97316', '#fb923c', '#fbbf24',
  '#facc15', '#d946ef',
]

interface Props {
  value: string
  onChange: (color: string) => void
}

export function ColorPicker({ value, onChange }: Props) {
  return (
    <div className={styles.grid}>
      {COLORES.map((color) => (
        <button
          key={color}
          className={[styles.swatch, value === color ? styles.selected : ''].join(' ')}
          style={{ background: color }}
          onClick={() => onChange(color)}
          aria-label={color}
          type="button"
        />
      ))}
    </div>
  )
}

export { COLORES }
