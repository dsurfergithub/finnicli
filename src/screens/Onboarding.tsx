import { Upload, TrendingUp } from 'lucide-react'
import { useStore } from '@/store/store'
import { Button } from '@/components/ui/Button'
import { ImporterWizard } from './Ajustes/ImporterWizard'
import styles from './Onboarding.module.css'

export function Onboarding() {
  const importerOpen = useStore((s) => s.importerOpen)
  const setImporterOpen = useStore((s) => s.setImporterOpen)

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.logo}>
          <TrendingUp size={48} strokeWidth={1.5} />
        </div>
        <h1 className={styles.title}>Finni</h1>
        <p className={styles.subtitle}>
          Tu finanzas personales,<br />sin complicaciones
        </p>
        <p className={styles.hint}>
          Empieza subiendo el extracto de tu banco para ver tu dashboard completo.
        </p>
        <Button
          variant="primary"
          size="lg"
          icon={<Upload size={18} />}
          onClick={() => setImporterOpen(true)}
          fullWidth
        >
          Subir mi primer extracto
        </Button>
      </div>

      <ImporterWizard open={importerOpen} onClose={() => setImporterOpen(false)} />
    </div>
  )
}
