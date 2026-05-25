import { NavLink } from 'react-router-dom'
import { BarChart3, List, PieChart, Tag, Settings } from 'lucide-react'
import { playClick } from '@/lib/audio'
import styles from './BottomNav.module.css'

const TABS = [
  { to: '/',          label: 'Resumen',     Icon: BarChart3 },
  { to: '/movs',      label: 'Movimientos', Icon: List      },
  { to: '/budget',    label: 'Presupuesto', Icon: PieChart  },
  { to: '/cats',      label: 'Categorías',  Icon: Tag       },
  { to: '/settings',  label: 'Ajustes',     Icon: Settings  },
]

export function BottomNav() {
  return (
    <nav className={styles.nav}>
      {TABS.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            [styles.tab, isActive ? styles.active : ''].join(' ')
          }
          onClick={playClick}
        >
          <Icon size={22} strokeWidth={1.8} />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
