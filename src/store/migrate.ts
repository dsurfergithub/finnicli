import type { FinniData } from '@/types'

const CURRENT_VERSION = 1

const migrations: Record<number, (s: unknown) => unknown> = {
  // v1 es el estado inicial — nada que migrar
  1: (s) => s,
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function migrate(persisted: unknown): FinniData {
  if (!isObject(persisted)) return makeEmptyState()

  const version = typeof persisted.schemaVersion === 'number'
    ? persisted.schemaVersion
    : 0

  let state = persisted as unknown

  // Aplica migraciones encadenadas desde la versión guardada hasta la actual
  for (let v = version + 1; v <= CURRENT_VERSION; v++) {
    if (migrations[v]) {
      state = migrations[v](state)
    }
  }

  // Garantiza que el estado tiene todos los campos requeridos
  return mergeWithDefaults(state as Partial<FinniData>)
}

function mergeWithDefaults(partial: Partial<FinniData>): FinniData {
  const defaults = makeEmptyState()
  return {
    ...defaults,
    ...partial,
    schemaVersion: CURRENT_VERSION,
    meta: {
      ...defaults.meta,
      ...(partial.meta ?? {}),
    },
    cuenta: {
      ...defaults.cuenta,
      ...(partial.cuenta ?? {}),
    },
  }
}

export function makeEmptyState(): FinniData {
  return {
    schemaVersion: CURRENT_VERSION,
    movimientos: [],
    categorias: defaultCategorias(),
    nominasAncla: [],
    mesesPersonalizados: [],
    budgetTemplate: {},
    budgetOverrides: {},
    cuenta: {},
    meta: {
      creadoEn: new Date().toISOString(),
      ultimaModificacion: new Date().toISOString(),
    },
  }
}

function defaultCategorias() {
  // Categorías iniciales con los colores del diseño
  const cats = [
    { nombre: 'Alimentación',   color: '#4ade80', icono: 'shopping-cart',  tipo: 'gasto' as const },
    { nombre: 'Transporte',     color: '#38bdf8', icono: 'car',            tipo: 'gasto' as const },
    { nombre: 'Vivienda',       color: '#f97316', icono: 'home',           tipo: 'gasto' as const },
    { nombre: 'Salud',          color: '#fb7185', icono: 'heart-pulse',    tipo: 'gasto' as const },
    { nombre: 'Ocio',           color: '#c084fc', icono: 'gamepad-2',      tipo: 'gasto' as const },
    { nombre: 'Restaurantes',   color: '#fbbf24', icono: 'utensils',       tipo: 'gasto' as const },
    { nombre: 'Ropa',           color: '#e879f9', icono: 'shirt',          tipo: 'gasto' as const },
    { nombre: 'Tecnología',     color: '#818cf8', icono: 'monitor',        tipo: 'gasto' as const },
    { nombre: 'Educación',      color: '#34d399', icono: 'book-open',      tipo: 'gasto' as const },
    { nombre: 'Viajes',         color: '#2dd4bf', icono: 'plane',          tipo: 'gasto' as const },
    { nombre: 'Suscripciones',  color: '#a78bfa', icono: 'repeat',         tipo: 'gasto' as const },
    { nombre: 'Nómina',         color: '#4ade80', icono: 'wallet',         tipo: 'ingreso' as const },
    { nombre: 'Otros ingresos', color: '#86efac', icono: 'trending-up',    tipo: 'ingreso' as const },
    { nombre: 'Sin clasificar', color: '#7a7a92', icono: 'circle-dashed',  tipo: 'ambos' as const },
  ]

  return cats.map((c, i) => ({
    id: slugify(c.nombre) as import('@/types').CategoriaId,
    nombre: c.nombre,
    color: c.color,
    icono: c.icono,
    tipo: c.tipo,
    orden: i,
  }))
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
