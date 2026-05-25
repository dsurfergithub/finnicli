import { useState, useRef } from 'react'
import {
  Upload, Download, Trash2, Calendar, Volume2, VolumeX,
} from 'lucide-react'
import { useStore } from '@/store/store'
import { useMeses } from '@/hooks/useFinni'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { ImporterWizard } from './ImporterWizard'
import { MesesSheet } from './MesesSheet'
import type { FinniData } from '@/types'
import styles from './Ajustes.module.css'

export function Ajustes() {
  const importerOpen = useStore((s) => s.importerOpen)
  const setImporterOpen = useStore((s) => s.setImporterOpen)
  const soundsEnabled = useStore((s) => s.soundsEnabled)
  const setSoundsEnabled = useStore((s) => s.setSoundsEnabled)
  const resetAll = useStore((s) => s.resetAll)
  const importData = useStore((s) => s.importData)
  const state = useStore()

  const meses = useMeses()

  const [mesesOpen, setMesesOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleExport = () => {
    const data: FinniData = {
      schemaVersion: state.schemaVersion,
      movimientos: state.movimientos,
      categorias: state.categorias,
      nominasAncla: state.nominasAncla,
      mesesPersonalizados: state.mesesPersonalizados,
      budgetTemplate: state.budgetTemplate,
      budgetOverrides: state.budgetOverrides,
      cuenta: state.cuenta,
      meta: state.meta,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finni-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJson = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string) as FinniData
        importData(data)
      } catch {
        alert('Archivo JSON inválido')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <h1 className={styles.title}>Ajustes</h1>
      </div>

      <div className={[styles.scroll, 'scroll-content'].join(' ')}>
        {/* Importar Excel */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Banco</h2>
          <button className={styles.row} onClick={() => setImporterOpen(true)}>
            <Upload size={18} className={styles.rowIcon} />
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>Importar extracto</span>
              <span className={styles.rowDesc}>Excel de CaixaBank</span>
            </div>
          </button>
        </div>

        {/* Meses financieros */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Meses financieros</h2>
          <button className={styles.row} onClick={() => setMesesOpen(true)}>
            <Calendar size={18} className={styles.rowIcon} />
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>Gestionar meses</span>
              <span className={styles.rowDesc}>{meses.length} meses configurados</span>
            </div>
          </button>
        </div>

        {/* Sonidos */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Preferencias</h2>
          <div className={styles.row}>
            {soundsEnabled ? <Volume2 size={18} className={styles.rowIcon} /> : <VolumeX size={18} className={styles.rowIcon} />}
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>Sonidos</span>
              <span className={styles.rowDesc}>{soundsEnabled ? 'Activados' : 'Desactivados'}</span>
            </div>
            <button
              className={[styles.toggle, soundsEnabled ? styles.toggleOn : ''].join(' ')}
              onClick={() => setSoundsEnabled(!soundsEnabled)}
              aria-label="Toggle sonidos"
            >
              <span className={styles.toggleThumb} />
            </button>
          </div>
        </div>

        {/* Backup */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Datos</h2>
          <button className={styles.row} onClick={handleExport}>
            <Download size={18} className={styles.rowIcon} />
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>Exportar backup</span>
              <span className={styles.rowDesc}>Descarga JSON con todos tus datos</span>
            </div>
          </button>
          <button className={styles.row} onClick={() => fileRef.current?.click()}>
            <Upload size={18} className={styles.rowIcon} />
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>Restaurar backup</span>
              <span className={styles.rowDesc}>Importa un JSON previamente exportado</span>
            </div>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files?.[0] && handleImportJson(e.target.files[0])}
          />
        </div>

        {/* Reset */}
        <div className={styles.section}>
          <Button
            variant="danger"
            fullWidth
            icon={<Trash2 size={16} />}
            onClick={() => setConfirmReset(true)}
          >
            Borrar todos los datos
          </Button>
        </div>

        <p className={styles.version}>Finni v4 · Hecho con ♥</p>
      </div>

      <ImporterWizard open={importerOpen} onClose={() => setImporterOpen(false)} />
      <MesesSheet open={mesesOpen} onClose={() => setMesesOpen(false)} />

      {/* Confirm reset */}
      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title="¿Borrar todos los datos?">
        <div className={styles.confirmContent}>
          <p className={styles.confirmText}>
            Esta acción eliminará todos tus movimientos, categorías, meses financieros y configuración.
            <strong> No se puede deshacer.</strong>
          </p>
          <Button variant="danger" fullWidth onClick={() => { resetAll(); setConfirmReset(false) }}>
            Sí, borrar todo
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setConfirmReset(false)}>
            Cancelar
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
