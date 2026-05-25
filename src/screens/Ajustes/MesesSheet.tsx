import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useStore } from '@/store/store'
import { useMeses } from '@/hooks/useFinni'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { crearMesFuturo, getMesReciente } from '@/lib/finmes'
import { formatFechaCorta } from '@/lib/dates'
import type { MesFinanciero } from '@/types'
import styles from './MesesSheet.module.css'

interface Props {
  open: boolean
  onClose: () => void
}

export function MesesSheet({ open, onClose }: Props) {
  const meses = useMeses()
  const mesesP = useStore((s) => s.mesesPersonalizados)
  const nominasAncla = useStore((s) => s.nominasAncla)
  const updateMes = useStore((s) => s.updateMesPersonalizado)
  const deleteMes = useStore((s) => s.deleteMesPersonalizado)
  const addMes = useStore((s) => s.addMesPersonalizado)
  const setMesesPersonalizados = useStore((s) => s.setMesesPersonalizados)

  const [tab, setTab] = useState<'meses' | 'nominas'>('meses')
  const [editingMes, setEditingMes] = useState<MesFinanciero | null>(null)

  const hayPersonalizados = mesesP.length > 0

  const handleCrearFuturo = () => {
    const ultimo = getMesReciente(meses)
    if (!ultimo) return
    const nuevo = crearMesFuturo(ultimo)
    // Si no había personalizados, copiar los derivados primero
    if (!hayPersonalizados) {
      setMesesPersonalizados([...meses, nuevo])
    } else {
      addMes(nuevo)
    }
  }

  const handleUpdateMes = (patch: Partial<MesFinanciero>) => {
    if (!editingMes) return
    // Si los meses son derivados, convertirlos a personalizados antes de editar
    if (!hayPersonalizados) {
      setMesesPersonalizados(meses.map((m) => m.id === editingMes.id ? { ...m, ...patch } : m))
    } else {
      updateMes(editingMes.id, patch)
    }
    setEditingMes(null)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Meses financieros">
      <div className={styles.container}>
        {/* Tabs */}
        <div className={styles.tabs}>
          <button
            className={[styles.tab, tab === 'meses' ? styles.tabActive : ''].join(' ')}
            onClick={() => setTab('meses')}
          >
            Meses ({meses.length})
          </button>
          <button
            className={[styles.tab, tab === 'nominas' ? styles.tabActive : ''].join(' ')}
            onClick={() => setTab('nominas')}
          >
            Nóminas ({nominasAncla.length})
          </button>
        </div>

        {tab === 'meses' && (
          <div className={styles.list}>
            <Button size="sm" variant="accent" icon={<Plus size={14} />} onClick={handleCrearFuturo}>
              Crear mes futuro
            </Button>
            {[...meses].reverse().map((mes) => (
              <button
                key={mes.id}
                className={styles.mesItem}
                onClick={() => setEditingMes(mes)}
              >
                <div className={styles.mesHeader}>
                  <span className={styles.mesNombre}>
                    {mes.nombre.toLowerCase()}
                    {mes.esEstimado && <span className={styles.badge}>estimado</span>}
                  </span>
                  <span className={styles.mesRango} data-mono>
                    {formatFechaCorta(mes.inicio)} – {formatFechaCorta(mes.fin)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === 'nominas' && (
          <div className={styles.list}>
            {nominasAncla.length === 0 ? (
              <p className={styles.empty}>Sin nóminas configuradas</p>
            ) : (
              [...nominasAncla].reverse().map((n) => (
                <div key={n.id} className={styles.nominaItem}>
                  <div>
                    <p className={styles.nominaConcepto}>{n.concepto}</p>
                    <p className={styles.nominaFecha} data-mono>{formatFechaCorta(n.fecha)}</p>
                  </div>
                  <span className={styles.nominaImporte} data-mono>
                    +{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n.importe)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Editar mes */}
      <Sheet open={!!editingMes} onClose={() => setEditingMes(null)} title={editingMes?.nombre.toLowerCase()}>
        {editingMes && (
          <div className={styles.mesForm}>
            <div className={styles.field}>
              <label className={styles.label}>Inicio</label>
              <input
                type="date"
                className={styles.input}
                value={editingMes.inicio}
                onChange={(e) => setEditingMes({ ...editingMes, inicio: e.target.value as MesFinanciero['inicio'] })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Fin</label>
              <input
                type="date"
                className={styles.input}
                value={editingMes.fin}
                onChange={(e) => setEditingMes({ ...editingMes, fin: e.target.value as MesFinanciero['fin'] })}
              />
            </div>
            <div className={styles.mesActions}>
              {hayPersonalizados && (
                <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => { deleteMes(editingMes.id); setEditingMes(null) }}>
                  Eliminar
                </Button>
              )}
              <Button variant="primary" onClick={() => handleUpdateMes({ inicio: editingMes.inicio, fin: editingMes.fin })}>
                Guardar
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </Sheet>
  )
}
