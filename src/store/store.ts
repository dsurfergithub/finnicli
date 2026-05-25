import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  FinniData, FinniUI,
  Movimiento, Categoria, NominaAncla, MesFinanciero,
  CuentaInfo, BudgetTemplate,
  MovimientoId, CategoriaId, MesId, NominaId, MesClave,
} from '@/types'
import { migrate, makeEmptyState } from './migrate'

// ── Tipos de acciones ─────────────────────────────────────────────────────

interface DataActions {
  // Movimientos
  addMovimiento: (m: Movimiento) => void
  addMovimientos: (ms: Movimiento[]) => void
  updateMovimiento: (id: MovimientoId, patch: Partial<Movimiento>) => void
  deleteMovimiento: (id: MovimientoId) => void
  deleteMovimientos: (ids: MovimientoId[]) => void
  recategorizarMovimientos: (ids: MovimientoId[], catId: CategoriaId) => void

  // Categorías
  addCategoria: (c: Categoria) => void
  updateCategoria: (id: CategoriaId, patch: Partial<Categoria>) => void
  deleteCategoria: (id: CategoriaId) => void
  fusionarCategorias: (fromId: CategoriaId, toId: CategoriaId) => void

  // Meses financieros
  setMesesPersonalizados: (meses: MesFinanciero[]) => void
  addMesPersonalizado: (m: MesFinanciero) => void
  updateMesPersonalizado: (id: MesId, patch: Partial<MesFinanciero>) => void
  deleteMesPersonalizado: (id: MesId) => void

  // Nóminas
  setNominasAncla: (ns: NominaAncla[]) => void
  addNominaAncla: (n: NominaAncla) => void
  deleteNominaAncla: (id: NominaId) => void

  // Cuenta
  setCuenta: (info: Partial<CuentaInfo>) => void

  // Budget
  setBudgetTemplate: (t: BudgetTemplate) => void
  setBudgetOverride: (mesClave: MesClave, catId: CategoriaId, tope: number) => void
  clearBudgetOverride: (mesClave: MesClave, catId?: CategoriaId) => void

  // Reset
  resetAll: () => void
  importData: (data: FinniData) => void
}

interface UIActions {
  setMesSeleccionado: (mes: MesClave | null) => void
  setSoundsEnabled: (v: boolean) => void
  setImporterOpen: (v: boolean) => void
}

type FinniStore = FinniData & FinniUI & DataActions & UIActions

// ── Store ─────────────────────────────────────────────────────────────────

export const useStore = create<FinniStore>()(
  persist(
    (set, _get) => ({
      // ─ Estado inicial ─
      ...makeEmptyState(),

      // ─ UI (efímero) ─
      mesSeleccionado: null,
      soundsEnabled: localStorage.getItem('finni_sounds') !== 'false',
      importerOpen: false,

      // ─ Movimientos ─
      addMovimiento: (m) => set((s) => ({
        movimientos: [...s.movimientos, m],
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      addMovimientos: (ms) => set((s) => {
        const hashes = new Set(s.movimientos.map((m) => m.hash))
        const nuevos = ms.filter((m) => !hashes.has(m.hash))
        return {
          movimientos: [...s.movimientos, ...nuevos],
          meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
        }
      }),

      updateMovimiento: (id, patch) => set((s) => ({
        movimientos: s.movimientos.map((m) => m.id === id ? { ...m, ...patch } : m),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      deleteMovimiento: (id) => set((s) => ({
        movimientos: s.movimientos.filter((m) => m.id !== id),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      deleteMovimientos: (ids) => set((s) => ({
        movimientos: s.movimientos.filter((m) => !ids.includes(m.id)),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      recategorizarMovimientos: (ids, catId) => set((s) => ({
        movimientos: s.movimientos.map((m) =>
          ids.includes(m.id) ? { ...m, categoria: catId } : m
        ),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      // ─ Categorías ─
      addCategoria: (c) => set((s) => ({
        categorias: [...s.categorias, c],
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      updateCategoria: (id, patch) => set((s) => ({
        categorias: s.categorias.map((c) => c.id === id ? { ...c, ...patch } : c),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      deleteCategoria: (id) => set((s) => ({
        categorias: s.categorias.filter((c) => c.id !== id),
        movimientos: s.movimientos.map((m) =>
          m.categoria === id
            ? { ...m, categoria: 'sin-clasificar' as CategoriaId }
            : m
        ),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      fusionarCategorias: (fromId, toId) => set((s) => ({
        categorias: s.categorias.filter((c) => c.id !== fromId),
        movimientos: s.movimientos.map((m) =>
          m.categoria === fromId ? { ...m, categoria: toId } : m
        ),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      // ─ Meses ─
      setMesesPersonalizados: (meses) => set((s) => ({
        mesesPersonalizados: meses,
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      addMesPersonalizado: (m) => set((s) => ({
        mesesPersonalizados: [...s.mesesPersonalizados, m].sort((a, b) =>
          a.inicio.localeCompare(b.inicio)
        ),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      updateMesPersonalizado: (id, patch) => set((s) => {
        const meses = s.mesesPersonalizados
          .map((m) => m.id === id ? { ...m, ...patch } : m)
          .sort((a, b) => a.inicio.localeCompare(b.inicio))
        return {
          mesesPersonalizados: resolveOverlaps(meses),
          meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
        }
      }),

      deleteMesPersonalizado: (id) => set((s) => ({
        mesesPersonalizados: s.mesesPersonalizados.filter((m) => m.id !== id),
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      // ─ Nóminas ─
      setNominasAncla: (ns) => set(() => ({
        nominasAncla: ns,
        meta: { meta: { ultimaModificacion: new Date().toISOString() } } as never,
      })),

      addNominaAncla: (n) => set((s) => ({
        nominasAncla: [...s.nominasAncla, n].sort((a, b) =>
          a.fecha.localeCompare(b.fecha)
        ),
      })),

      deleteNominaAncla: (id) => set((s) => ({
        nominasAncla: s.nominasAncla.filter((n) => n.id !== id),
      })),

      // ─ Cuenta ─
      setCuenta: (info) => set((s) => ({
        cuenta: { ...s.cuenta, ...info },
        meta: { ...s.meta, ultimaModificacion: new Date().toISOString() },
      })),

      // ─ Budget ─
      setBudgetTemplate: (t) => set(() => ({ budgetTemplate: t })),

      setBudgetOverride: (mesClave, catId, tope) => set((s) => ({
        budgetOverrides: {
          ...s.budgetOverrides,
          [mesClave]: {
            ...(s.budgetOverrides[mesClave] ?? {}),
            [catId]: tope,
          },
        },
      })),

      clearBudgetOverride: (mesClave, catId) => set((s) => {
        if (!catId) {
          const { [mesClave]: _, ...rest } = s.budgetOverrides
          return { budgetOverrides: rest }
        }
        const mesOverrides = { ...(s.budgetOverrides[mesClave] ?? {}) }
        delete mesOverrides[catId]
        return {
          budgetOverrides: { ...s.budgetOverrides, [mesClave]: mesOverrides },
        }
      }),

      // ─ Reset / Import ─
      resetAll: () => set(() => ({
        ...makeEmptyState(),
        mesSeleccionado: null,
        importerOpen: false,
      })),

      importData: (data) => set(() => ({
        ...data,
        mesSeleccionado: null,
        importerOpen: false,
      })),

      // ─ UI ─
      setMesSeleccionado: (mes) => set(() => ({ mesSeleccionado: mes })),

      setSoundsEnabled: (v) => {
        localStorage.setItem('finni_sounds', String(v))
        set(() => ({ soundsEnabled: v }))
      },

      setImporterOpen: (v) => set(() => ({ importerOpen: v })),
    }),
    {
      name: 'finni_v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        schemaVersion: state.schemaVersion,
        movimientos: state.movimientos,
        categorias: state.categorias,
        nominasAncla: state.nominasAncla,
        mesesPersonalizados: state.mesesPersonalizados,
        budgetTemplate: state.budgetTemplate,
        budgetOverrides: state.budgetOverrides,
        cuenta: state.cuenta,
        meta: state.meta,
      }),
      version: 1,
      migrate: (persisted, _version) => migrate(persisted),
    }
  )
)

// ── Helpers ───────────────────────────────────────────────────────────────

function resolveOverlaps(meses: MesFinanciero[]): MesFinanciero[] {
  const sorted = [...meses].sort((a, b) => a.inicio.localeCompare(b.inicio))
  for (let i = 0; i < sorted.length - 1; i++) {
    const cur = sorted[i]
    const next = sorted[i + 1]
    if (cur.fin >= next.inicio) {
      // Retrocede el fin del actual al día anterior al inicio del siguiente
      const nextInicio = new Date(next.inicio)
      nextInicio.setDate(nextInicio.getDate() - 1)
      sorted[i] = {
        ...cur,
        fin: nextInicio.toISOString().slice(0, 10) as MesFinanciero['fin'],
      }
    }
  }
  return sorted
}
