import { useState } from 'react'
import { useStore } from '@/store/store'
import { useMeses, useMesActual, useSaldoCalculado, useCategoriaStats } from '@/hooks/useFinni'
import { FinMesSelector } from '@/components/ui/FinMesSelector'
import { SaldoCard } from './SaldoCard'
import { StatsBar } from './StatsBar'
import { CategoriasBars } from './CategoriasBars'
import { EvolucionChart } from './EvolucionChart'
import { CategoriaDetail } from './CategoriaDetail'
import type { CategoriaStats } from '@/types'
import styles from './Dashboard.module.css'

export function Dashboard() {
  const meses = useMeses()
  const mesActual = useMesActual()
  const saldo = useSaldoCalculado()
  const stats = useCategoriaStats(mesActual)
  const setMes = useStore((s) => s.setMesSeleccionado)
  const clave = useStore((s) => s.mesSeleccionado)

  const [view, setView] = useState<'bars' | 'donut'>('bars')
  const [catDetail, setCatDetail] = useState<CategoriaStats | null>(null)

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <FinMesSelector
          meses={meses}
          mesActual={clave ?? (mesActual?.clave ?? null)}
          onChange={setMes}
        />
      </div>

      <div className={[styles.scroll, 'scroll-content'].join(' ')}>
        <SaldoCard saldo={saldo} mes={mesActual} />
        <StatsBar mes={mesActual} />

        <div className={styles.viewToggle}>
          <button
            className={[styles.toggleBtn, view === 'bars' ? styles.toggleActive : ''].join(' ')}
            onClick={() => setView('bars')}
          >
            Barras
          </button>
          <button
            className={[styles.toggleBtn, view === 'donut' ? styles.toggleActive : ''].join(' ')}
            onClick={() => setView('donut')}
          >
            Donut
          </button>
        </div>

        {view === 'bars' ? (
          <CategoriasBars stats={stats} onCatClick={setCatDetail} />
        ) : (
          <CategoriasBars stats={stats} onCatClick={setCatDetail} donut />
        )}

        <EvolucionChart />
      </div>

      <CategoriaDetail
        stat={catDetail}
        mes={mesActual}
        onClose={() => setCatDetail(null)}
      />
    </div>
  )
}
