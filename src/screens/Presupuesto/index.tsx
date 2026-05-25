import { useState } from 'react'
import { useStore } from '@/store/store'
import { useMeses, useMesActual, usePresupuestoMes, useRunway } from '@/hooks/useFinni'
import { FinMesSelector } from '@/components/ui/FinMesSelector'
import { RunwayCard } from './RunwayCard'
import { BudgetList } from './BudgetList'
import styles from './Presupuesto.module.css'

export function Presupuesto() {
  const meses = useMeses()
  const mesActual = useMesActual()
  const mesClave = useStore((s) => s.mesSeleccionado)
  const setMes = useStore((s) => s.setMesSeleccionado)
  const presupuesto = usePresupuestoMes(mesActual)
  const runway = useRunway(mesActual)
  const clearOverrides = useStore((s) => s.clearBudgetOverride)

  const [acumulado, setAcumulado] = useState<'mes' | 'anyo' | 'rodante'>('mes')

  const tieneOverrides = presupuesto.some((p) => p.esOverride)

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <FinMesSelector
          meses={meses}
          mesActual={mesClave ?? (mesActual?.clave ?? null)}
          onChange={setMes}
        />
        <div className={styles.acumuladoToggle}>
          {(['mes', 'anyo', 'rodante'] as const).map((v) => (
            <button
              key={v}
              className={[styles.toggleBtn, acumulado === v ? styles.toggleActive : ''].join(' ')}
              onClick={() => setAcumulado(v)}
            >
              {v === 'mes' ? 'Este mes' : v === 'anyo' ? 'Año natural' : '12 meses'}
            </button>
          ))}
        </div>
      </div>

      <div className={[styles.scroll, 'scroll-content'].join(' ')}>
        {runway && <RunwayCard runway={runway} />}

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Por categoría</h2>
            {tieneOverrides && mesActual && (
              <button
                className={styles.clearBtn}
                onClick={() => clearOverrides(mesActual.clave)}
              >
                Limpiar overrides
              </button>
            )}
          </div>
          <BudgetList presupuesto={presupuesto} mes={mesActual} />
        </div>
      </div>
    </div>
  )
}
