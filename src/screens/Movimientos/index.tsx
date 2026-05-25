import { useState, useMemo } from 'react'
import { Plus, Search, CheckSquare, Square, Trash2, Tag } from 'lucide-react'
import { useStore } from '@/store/store'
import { useMeses, useMesActual, useMovimientosMes } from '@/hooks/useFinni'
import { FinMesSelector } from '@/components/ui/FinMesSelector'
import { Button } from '@/components/ui/Button'
import { MovimientoItem } from './MovimientoItem'
import { MovimientoEditor } from './MovimientoEditor'
import { CategorizarSheet } from './CategorizarSheet'
import type { Movimiento, MovimientoId } from '@/types'
import { playDelete } from '@/lib/audio'
import styles from './Movimientos.module.css'

export function Movimientos() {
  const meses = useMeses()
  const mesActual = useMesActual()
  const setMes = useStore((s) => s.setMesSeleccionado)
  const mesClave = useStore((s) => s.mesSeleccionado)
  const deleteMovimientos = useStore((s) => s.deleteMovimientos)

  const movs = useMovimientosMes(mesActual)
  const [query, setQuery] = useState('')
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<Set<MovimientoId>>(new Set())
  const [editingMov, setEditingMov] = useState<Movimiento | null>(null)
  const [addingNew, setAddingNew] = useState(false)
  const [catSheetOpen, setCatSheetOpen] = useState(false)

  const filtered = useMemo(() => {
    if (!query.trim()) return movs
    const q = query.toLowerCase()
    return movs.filter(
      (m) =>
        m.concepto.toLowerCase().includes(q) ||
        m.tags?.some((t) => t.toLowerCase().includes(q))
    )
  }, [movs, query])

  const sorted = [...filtered].sort((a, b) => b.fecha.localeCompare(a.fecha))

  const toggleSelect = (id: MovimientoId) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleDeleteSelected = () => {
    playDelete()
    deleteMovimientos([...selected] as MovimientoId[])
    setSelected(new Set())
    setSelecting(false)
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <FinMesSelector
          meses={meses}
          mesActual={mesClave ?? (mesActual?.clave ?? null)}
          onChange={setMes}
        />
        <div className={styles.searchRow}>
          <div className={styles.searchWrap}>
            <Search size={14} className={styles.searchIcon} />
            <input
              className={styles.search}
              placeholder="Buscar movimientos..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            className={[styles.selectBtn, selecting ? styles.selectActive : ''].join(' ')}
            onClick={() => { setSelecting((v) => !v); setSelected(new Set()) }}
          >
            {selecting ? <CheckSquare size={18} /> : <Square size={18} />}
          </button>
        </div>
      </div>

      {selecting && selected.size > 0 && (
        <div className={styles.selectionBar}>
          <span className={styles.selCount}>{selected.size} seleccionados</span>
          <div className={styles.selActions}>
            <Button size="sm" variant="accent" icon={<Tag size={14} />} onClick={() => setCatSheetOpen(true)}>
              Categorizar
            </Button>
            <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={handleDeleteSelected}>
              Borrar
            </Button>
          </div>
        </div>
      )}

      <div className={[styles.scroll, 'scroll-content'].join(' ')}>
        {sorted.length === 0 ? (
          <div className={styles.empty}>
            <p>{query ? 'Sin resultados' : 'Sin movimientos este mes'}</p>
          </div>
        ) : (
          sorted.map((m) => (
            <MovimientoItem
              key={m.id}
              movimiento={m}
              selecting={selecting}
              selected={selected.has(m.id)}
              onSelect={() => toggleSelect(m.id)}
              onTap={() => !selecting && setEditingMov(m)}
            />
          ))
        )}
      </div>

      <button className={styles.fab} onClick={() => setAddingNew(true)} aria-label="Añadir movimiento">
        <Plus size={24} />
      </button>

      <MovimientoEditor
        movimiento={editingMov}
        open={!!editingMov}
        onClose={() => setEditingMov(null)}
        mes={mesActual}
      />

      <MovimientoEditor
        movimiento={null}
        open={addingNew}
        onClose={() => setAddingNew(false)}
        mes={mesActual}
        isNew
      />

      <CategorizarSheet
        open={catSheetOpen}
        onClose={() => setCatSheetOpen(false)}
        selectedIds={[...selected] as MovimientoId[]}
        onDone={() => { setCatSheetOpen(false); setSelected(new Set()); setSelecting(false) }}
      />
    </div>
  )
}
