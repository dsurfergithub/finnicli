import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from '@/store/store'
import { BottomNav } from '@/components/ui/BottomNav'
import { Dashboard } from '@/screens/Dashboard'
import { Movimientos } from '@/screens/Movimientos'
import { Presupuesto } from '@/screens/Presupuesto'
import { Categorias } from '@/screens/Categorias'
import { Ajustes } from '@/screens/Ajustes'
import { Onboarding } from '@/screens/Onboarding'
import styles from './App.module.css'

export default function App() {
  const movimientos = useStore((s) => s.movimientos)
  const hasData = movimientos.length > 0

  return (
    <BrowserRouter>
      <div className={styles.app}>
        {!hasData ? (
          <Onboarding />
        ) : (
          <>
            <main className={styles.main}>
              <Routes>
                <Route path="/"         element={<Dashboard />} />
                <Route path="/movs"     element={<Movimientos />} />
                <Route path="/budget"   element={<Presupuesto />} />
                <Route path="/cats"     element={<Categorias />} />
                <Route path="/settings" element={<Ajustes />} />
                <Route path="*"         element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <BottomNav />
          </>
        )}
      </div>
    </BrowserRouter>
  )
}
