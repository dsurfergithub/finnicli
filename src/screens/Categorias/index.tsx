import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useStore } from '@/store/store'
import { LucideIcon } from '@/components/ui/IconPicker'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { ColorPicker } from '@/components/ui/ColorPicker'
import { IconPicker } from '@/components/ui/IconPicker'
import type { Categoria, CategoriaId } from '@/types'
import styles from './Categorias.module.css'

const DEFAULT_COLOR = '#b794ff'

export function Categorias() {
  const categorias = useStore((s) => s.categorias)
  const movimientos = useStore((s) => s.movimientos)
  const addCategoria = useStore((s) => s.addCategoria)
  const updateCategoria = useStore((s) => s.updateCategoria)
  const deleteCategoria = useStore((s) => s.deleteCategoria)
  const fusionar = useStore((s) => s.fusionarCategorias)

  const [editing, setEditing] = useState<Categoria | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [fusionFrom, setFusionFrom] = useState<CategoriaId | null>(null)
  const [fusionSheetOpen, setFusionSheetOpen] = useState(false)

  // Stats: total gastado por categoría (all-time)
  const statsByCat: Record<string, number> = {}
  for (const m of movimientos.filter((m) => m.importe < 0)) {
    statsByCat[m.categoria] = (statsByCat[m.categoria] ?? 0) + Math.abs(m.importe)
  }

  const sorted = [...categorias].sort((a, b) => (statsByCat[b.id] ?? 0) - (statsByCat[a.id] ?? 0))

  const openNew = () => {
    setEditing({ id: '' as CategoriaId, nombre: '', color: DEFAULT_COLOR, tipo: 'gasto' })
    setIsNew(true)
  }

  const openEdit = (cat: Categoria) => { setEditing(cat); setIsNew(false) }

  const handleSave = () => {
    if (!editing || !editing.nombre.trim()) return
    if (isNew) {
      const id = editing.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') as CategoriaId
      addCategoria({ ...editing, id, orden: categorias.length })
    } else {
      updateCategoria(editing.id, {
        nombre: editing.nombre,
        color: editing.color,
        icono: editing.icono,
        tipo: editing.tipo,
      })
    }
    setEditing(null)
  }

  const handleDelete = () => {
    if (!editing || isNew) return
    deleteCategoria(editing.id)
    setEditing(null)
  }

  const handleFusion = (toId: CategoriaId) => {
    if (!fusionFrom) return
    fusionar(fusionFrom, toId)
    setFusionFrom(null)
    setFusionSheetOpen(false)
    setEditing(null)
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <h1 className={styles.title}>Categorías</h1>
        <button className={styles.addBtn} onClick={openNew} aria-label="Nueva categoría">
          <Plus size={20} />
        </button>
      </div>

      <div className={[styles.scroll, 'scroll-content'].join(' ')}>
        {sorted.map((cat) => (
          <button key={cat.id} className={styles.row} onClick={() => openEdit(cat)}>
            <div className={styles.iconWrap} style={{ background: cat.color + '22', color: cat.color }}>
              <LucideIcon name={cat.icono ?? 'circle'} size={18} />
            </div>
            <div className={styles.info}>
              <span className={styles.name}>{cat.nombre}</span>
              <span className={styles.tipo}>{cat.tipo}</span>
            </div>
            {statsByCat[cat.id] ? (
              <span className={styles.total} data-mono>
                {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(statsByCat[cat.id])}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Editor sheet */}
      <Sheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title={isNew ? 'Nueva categoría' : 'Editar categoría'}
      >
        {editing && (
          <div className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label}>Nombre</label>
              <input
                className={styles.input}
                placeholder="Nombre de la categoría"
                value={editing.nombre}
                onChange={(e) => setEditing({ ...editing, nombre: e.target.value })}
                autoFocus
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Tipo</label>
              <div className={styles.tipoToggle}>
                {(['gasto', 'ingreso', 'ambos'] as const).map((t) => (
                  <button
                    key={t}
                    className={[styles.tipoBtn, editing.tipo === t ? styles.tipoActive : ''].join(' ')}
                    onClick={() => setEditing({ ...editing, tipo: t })}
                    type="button"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Color</label>
              <ColorPicker
                value={editing.color}
                onChange={(color) => setEditing({ ...editing, color })}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Icono</label>
              <IconPicker
                value={editing.icono}
                onChange={(icono) => setEditing({ ...editing, icono })}
              />
            </div>

            <div className={styles.actions}>
              {!isNew && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setFusionFrom(editing.id); setFusionSheetOpen(true) }}
                  >
                    Fusionar
                  </Button>
                  <Button variant="danger" size="sm" onClick={handleDelete}>
                    Eliminar
                  </Button>
                </>
              )}
              <Button variant="primary" onClick={handleSave}>
                {isNew ? 'Crear' : 'Guardar'}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Fusion picker */}
      <Sheet open={fusionSheetOpen} onClose={() => setFusionSheetOpen(false)} title="Fusionar con...">
        <div className={styles.fusionList}>
          {categorias
            .filter((c) => c.id !== fusionFrom)
            .map((cat) => (
              <button key={cat.id} className={styles.fusionItem} onClick={() => handleFusion(cat.id)}>
                <div className={styles.iconWrap} style={{ background: cat.color + '22', color: cat.color }}>
                  <LucideIcon name={cat.icono ?? 'circle'} size={14} />
                </div>
                {cat.nombre}
              </button>
            ))}
        </div>
      </Sheet>
    </div>
  )
}
