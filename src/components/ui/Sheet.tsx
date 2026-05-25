import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { playSheetOpen, playSheetClose } from '@/lib/audio'
import styles from './Sheet.module.css'

interface Props {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  size?: 'default' | 'full'
}

export function Sheet({ open, onClose, title, children, size = 'default' }: Props) {
  const hasPlayedOpen = useRef(false)

  useEffect(() => {
    if (open && !hasPlayedOpen.current) {
      playSheetOpen()
      hasPlayedOpen.current = true
    }
    if (!open) {
      hasPlayedOpen.current = false
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playSheetClose()
        onClose()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  // Bloquea scroll del body cuando el sheet está abierto
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  const handleBackdropClick = () => {
    playSheetClose()
    onClose()
  }

  const handleCloseBtn = () => {
    playSheetClose()
    onClose()
  }

  return (
    <div className={styles.overlay} onClick={handleBackdropClick} role="dialog" aria-modal>
      <div
        className={[styles.sheet, size === 'full' ? styles.full : ''].join(' ')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          {title && <h2 className={styles.title}>{title}</h2>}
          <button
            className={styles.closeBtn}
            onClick={handleCloseBtn}
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  )
}
