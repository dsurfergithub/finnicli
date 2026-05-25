import { useState } from 'react'
import { useStore } from '@/store/store'
import type { MesFinanciero, PresupuestoMes, CategoriaId } from '@/types'
import { LucideIcon } from '@/components/ui/IconPicker'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import styles from './BudgetList.module.css'

function formatEuro(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
}

interface Props {
  presupuesto: PresupuestoMes[]
  mes: MesFinanciero | null
}

export function BudgetList({ presupuesto, mes }: Props) {
  const categorias = useStore((s) => s.categorias)
  const setBudgetTemplate = useStore((s) => s.setBudgetTemplate)
  const setBudgetOverride = useStore((s) => s.setBudgetOverride)
  const budgetTemplate = useStore((s) => s.budgetTemplate)
  const movimientos = useStore((s) => s.movimientos)

  const [editing, setEditing] = useState<{ catId: CategoriaId; tope: string } | null>(null)
  const [scope, setScope] = useState<'template' | 'mes'>('template')

  const handleSaveTope = () => {
    if (!editing) return
    const val = parseFloat(editing.tope.replace(',', '.'))
    if (isNaN(val) || val < 0) return

    if (scope === 'template') {
      setBudgetTemplate({ ...budgetTemplate, [editing.catId]: val })
    } else if (mes) {
      setBudgetOverride(mes.clave, editing.catId, val)
    }
    setEditing(null)
  }

  const handleAutoFill = () => {
    // Calcula media histórica por categoría
    const gastos = movimientos.filter((m) => m.importe < 0)
    const byCat: Record<string, number[]> = {}
    for (const m of gastos) {
      if (!byCat[m.categoria]) byCat[m.categoria] = []
      byCat[m.categoria].push(Math.abs(m.importe))
    }
    const template: Record<string, number> = {}
    for (const [catId, amounts] of Object.entries(byCat)) {
      const media = amounts.reduce((a, b) => a + b, 0) / amounts.length
      template[catId] = Math.ceil(media / 5) * 5 // redondea a múltiplos de 5
    }
    setBudgetTemplate(template)
  }

  const allCats = categorias.filter((c) => c.tipo !== 'ingreso')

  return (
    <>
      <div className={styles.actions}>
        <Button size="sm" variant="ghost" onClick={handleAutoFill}>
          Auto-rellenar desde histórico
        </Button>
      </div>

      <div className={styles.list}>
        {allCats.map((cat) => {
          const entry = presupuesto.find((p) => p.catId === cat.id)
          const gastado = entry?.gastado ?? 0
          const tope = entry?.tope ?? 0
          const pct = tope > 0 ? Math.min((gastado / tope) * 100, 100) : 0
          const over = tope > 0 && gastado > tope

          return (
            <button
              key={cat.id}
              className={styles.row}
              onClick={() => setEditing({ catId: cat.id, tope: String(tope) })}
            >
              <div className={styles.iconWrap} style={{ background: cat.color + '22', color: cat.color }}>
                <LucideIcon name={cat.icono ?? 'circle'} size={14} />
              </div>
              <div className={styles.info}>
                <div className={styles.nameRow}>
                  <span className={styles.name}>
                    {cat.nombre}
                    {entry?.esOverride && <span className={styles.mod}>MOD</span>}
                  </span>
                  <span className={styles.amounts} data-mono>
                    <span className={over ? styles.over : ''}>{formatEuro(gastado)}</span>
                    {tope > 0 && <span className={styles.tope}> / {formatEuro(tope)}</span>}
                  </span>
                </div>
                {tope > 0 && (
                  <div className={styles.track}>
                    <div
                      className={[styles.fill, over ? styles.fillOver : ''].join(' ')}
                      style={{ width: `${pct}%`, background: over ? undefined : cat.color + 'cc' }}
                    />
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>

      <Sheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Tope — ${categorias.find((c) => c.id === editing?.catId)?.nombre ?? ''}`}
      >
        {editing && (
          <div className={styles.editorForm}>
            <div className={styles.scopeToggle}>
              <button
                className={[styles.scopeBtn, scope === 'template' ? styles.scopeActive : ''].join(' ')}
                onClick={() => setScope('template')}
              >
                Todos los meses
              </button>
              <button
                className={[styles.scopeBtn, scope === 'mes' ? styles.scopeActive : ''].join(' ')}
                onClick={() => setScope('mes')}
                disabled={!mes}
              >
                Solo {mes?.nombre.toLowerCase() ?? 'este mes'}
              </button>
            </div>

            <input
              className={styles.topeInput}
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={editing.tope}
              onChange={(e) => setEditing({ ...editing, tope: e.target.value })}
              autoFocus
            />

            <Button variant="primary" fullWidth onClick={handleSaveTope}>
              Guardar tope
            </Button>
          </div>
        )}
      </Sheet>
    </>
  )
}
