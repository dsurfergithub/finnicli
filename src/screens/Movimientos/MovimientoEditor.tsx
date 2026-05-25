import { useState, useEffect } from 'react'
import { Trash2 } from 'lucide-react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/store/store'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import type { Movimiento, MesFinanciero, CategoriaId, MovimientoId, MovimientoHash } from '@/types'
import { today } from '@/lib/dates'
import { playIngreso, playGasto, playDelete } from '@/lib/audio'
import styles from './MovimientoEditor.module.css'

interface Props {
  movimiento: Movimiento | null
  open: boolean
  onClose: () => void
  mes: MesFinanciero | null
  isNew?: boolean
}

export function MovimientoEditor({ movimiento, open, onClose, mes, isNew = false }: Props) {
  const categorias = useStore((s) => s.categorias)
  const addMovimiento = useStore((s) => s.addMovimiento)
  const updateMovimiento = useStore((s) => s.updateMovimiento)
  const deleteMovimiento = useStore((s) => s.deleteMovimiento)

  // Fecha por defecto: hoy si cae en el rango del mes, sino el último día del mes
  const defaultFecha = (): string => {
    const t = today()
    if (!mes) return t
    if (t >= mes.inicio && t <= mes.fin) return t
    return mes.fin
  }

  const [concepto, setConcepto] = useState('')
  const [importe, setImporte] = useState('')
  const [fecha, setFecha] = useState(defaultFecha)
  const [tipo, setTipo] = useState<'gasto' | 'ingreso'>('gasto')
  const [catId, setCatId] = useState<CategoriaId | ''>('')
  const [tags, setTags] = useState('')
  const [notas, setNotas] = useState('')

  useEffect(() => {
    if (!open) return
    if (movimiento) {
      setConcepto(movimiento.concepto)
      setImporte(String(Math.abs(movimiento.importe)))
      setFecha(movimiento.fecha)
      setTipo(movimiento.importe > 0 ? 'ingreso' : 'gasto')
      setCatId(movimiento.categoria)
      setTags(movimiento.tags?.join(', ') ?? '')
      setNotas(movimiento.notas ?? '')
    } else {
      setConcepto('')
      setImporte('')
      setFecha(defaultFecha())
      setTipo('gasto')
      setCatId(categorias.find((c) => c.tipo === 'gasto')?.id ?? '')
      setTags('')
      setNotas('')
    }
  }, [open, movimiento])

  const handleSave = () => {
    const importeNum = parseFloat(importe.replace(',', '.'))
    if (!concepto.trim() || isNaN(importeNum) || importeNum <= 0) return

    const finalImporte = tipo === 'gasto' ? -importeNum : importeNum
    const hashStr = `${fecha}|${finalImporte.toFixed(2)}|${concepto.trim().toLowerCase()}`

    if (isNew || !movimiento) {
      addMovimiento({
        id: uuid() as MovimientoId,
        fecha: fecha as Movimiento['fecha'],
        importe: finalImporte,
        concepto: concepto.trim(),
        categoria: (catId || 'sin-clasificar') as CategoriaId,
        tipo: tipo === 'ingreso' ? 'ingreso' : 'gasto',
        fuente: 'manual',
        hash: hashStr as MovimientoHash,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        notas: notas.trim() || undefined,
      })
    } else {
      updateMovimiento(movimiento.id, {
        concepto: concepto.trim(),
        importe: finalImporte,
        fecha: fecha as Movimiento['fecha'],
        categoria: (catId || 'sin-clasificar') as CategoriaId,
        tipo: tipo === 'ingreso' ? 'ingreso' : 'gasto',
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        notas: notas.trim() || undefined,
      })
    }

    tipo === 'ingreso' ? playIngreso() : playGasto()
    onClose()
  }

  const handleDelete = () => {
    if (!movimiento) return
    playDelete()
    deleteMovimiento(movimiento.id)
    onClose()
  }

  const catsFiltradas = categorias.filter(
    (c) => c.tipo === 'ambos' || c.tipo === tipo
  )

  return (
    <Sheet open={open} onClose={onClose} title={isNew ? 'Nuevo movimiento' : 'Editar movimiento'}>
      <div className={styles.form}>
        {/* Tipo */}
        <div className={styles.tipoToggle}>
          <button
            className={[styles.tipoBtn, tipo === 'gasto' ? styles.tipoBtnActive : ''].join(' ')}
            style={tipo === 'gasto' ? { borderColor: 'var(--danger)', color: 'var(--danger)', background: 'var(--danger-soft)' } : {}}
            onClick={() => setTipo('gasto')}
            type="button"
          >
            Gasto
          </button>
          <button
            className={[styles.tipoBtn, tipo === 'ingreso' ? styles.tipoBtnActive : ''].join(' ')}
            style={tipo === 'ingreso' ? { borderColor: 'var(--success)', color: 'var(--success)', background: 'var(--success-soft)' } : {}}
            onClick={() => setTipo('ingreso')}
            type="button"
          >
            Ingreso
          </button>
        </div>

        {/* Importe */}
        <div className={styles.field}>
          <label className={styles.label}>Importe (€)</label>
          <input
            className={styles.input}
            type="number"
            inputMode="decimal"
            placeholder="0,00"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '24px', textAlign: 'center' }}
          />
        </div>

        {/* Concepto */}
        <div className={styles.field}>
          <label className={styles.label}>Concepto</label>
          <input
            className={styles.input}
            placeholder="Descripción..."
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
          />
        </div>

        {/* Fecha */}
        <div className={styles.field}>
          <label className={styles.label}>Fecha</label>
          <input
            className={styles.input}
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </div>

        {/* Categoría */}
        <div className={styles.field}>
          <label className={styles.label}>Categoría</label>
          <select
            className={styles.input}
            value={catId}
            onChange={(e) => setCatId(e.target.value as CategoriaId)}
          >
            <option value="">Sin clasificar</option>
            {catsFiltradas.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div className={styles.field}>
          <label className={styles.label}>Tags (separados por coma)</label>
          <input
            className={styles.input}
            placeholder="vacaciones, ocio..."
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        {/* Notas */}
        <div className={styles.field}>
          <label className={styles.label}>Notas</label>
          <textarea
            className={[styles.input, styles.textarea].join(' ')}
            placeholder="Notas adicionales..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={2}
          />
        </div>

        <div className={styles.actions}>
          {!isNew && (
            <Button variant="danger" icon={<Trash2 size={16} />} onClick={handleDelete}>
              Borrar
            </Button>
          )}
          <Button variant="primary" fullWidth={isNew} onClick={handleSave}>
            {isNew ? 'Añadir' : 'Guardar'}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
