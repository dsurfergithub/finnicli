import { useState } from 'react'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import type { MesFinanciero, MesClave } from '@/types'
import { Sheet } from './Sheet'
import { formatFechaCorta } from '@/lib/dates'
import styles from './FinMesSelector.module.css'

interface Props {
  meses: MesFinanciero[]
  mesActual: MesClave | null
  onChange: (clave: MesClave) => void
}

export function FinMesSelector({ meses, mesActual, onChange }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false)

  const idx = meses.findIndex((m) => m.clave === mesActual)
  const mes = idx >= 0 ? meses[idx] : meses[meses.length - 1]

  const goBack = () => {
    if (idx > 0) onChange(meses[idx - 1].clave)
  }
  const goForward = () => {
    if (idx < meses.length - 1) onChange(meses[idx + 1].clave)
  }

  if (!mes) return null

  return (
    <>
      <div className={styles.selector}>
        <button
          className={styles.arrow}
          onClick={goBack}
          disabled={idx <= 0}
          aria-label="Mes anterior"
        >
          <ChevronLeft size={20} />
        </button>

        <button className={styles.center} onClick={() => setPickerOpen(true)}>
          <span className={styles.nombre}>{mes.nombre.toLowerCase()}</span>
          <span className={styles.rango} data-mono>
            {formatFechaCorta(mes.inicio)} – {formatFechaCorta(mes.fin)}
          </span>
        </button>

        <button
          className={styles.arrow}
          onClick={goForward}
          disabled={idx >= meses.length - 1}
          aria-label="Mes siguiente"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <Sheet open={pickerOpen} onClose={() => setPickerOpen(false)} title="Seleccionar mes">
        <div className={styles.pickerList}>
          {[...meses].reverse().map((m) => (
            <button
              key={m.clave}
              className={[styles.pickerItem, m.clave === mesActual ? styles.active : ''].join(' ')}
              onClick={() => { onChange(m.clave); setPickerOpen(false) }}
            >
              <div className={styles.pickerNombre}>
                <Calendar size={14} />
                {m.nombre.toLowerCase()}
                {m.esEstimado && <span className={styles.badge}>estimado</span>}
              </div>
              <span className={styles.pickerRango} data-mono>
                {formatFechaCorta(m.inicio)} – {formatFechaCorta(m.fin)}
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </>
  )
}
