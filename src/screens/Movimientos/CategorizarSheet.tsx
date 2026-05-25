import { useStore } from '@/store/store'
import { Sheet } from '@/components/ui/Sheet'
import { LucideIcon } from '@/components/ui/IconPicker'
import type { CategoriaId, MovimientoId } from '@/types'
import styles from './CategorizarSheet.module.css'

interface Props {
  open: boolean
  onClose: () => void
  selectedIds: MovimientoId[]
  onDone: () => void
}

export function CategorizarSheet({ open, onClose, selectedIds, onDone }: Props) {
  const categorias = useStore((s) => s.categorias)
  const recategorizar = useStore((s) => s.recategorizarMovimientos)

  const handleSelect = (catId: CategoriaId) => {
    recategorizar(selectedIds, catId)
    onDone()
  }

  return (
    <Sheet open={open} onClose={onClose} title={`Categorizar ${selectedIds.length} movimientos`}>
      <div className={styles.list}>
        {categorias.map((cat) => (
          <button key={cat.id} className={styles.item} onClick={() => handleSelect(cat.id)}>
            <div
              className={styles.icon}
              style={{ background: cat.color + '22', color: cat.color }}
            >
              <LucideIcon name={cat.icono ?? 'circle'} size={16} />
            </div>
            <span className={styles.nombre}>{cat.nombre}</span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}
