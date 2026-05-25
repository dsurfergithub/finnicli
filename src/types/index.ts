// ── Branded primitives ────────────────────────────────────────────────────

declare const __brand: unique symbol
type Brand<T, B> = T & { [__brand]: B }

export type LocalDateString = Brand<string, 'LocalDate'>   // 'YYYY-MM-DD'
export type MovimientoHash = Brand<string, 'Hash'>
export type CategoriaId = Brand<string, 'CategoriaId'>
export type MovimientoId = Brand<string, 'MovimientoId'>
export type MesId = Brand<string, 'MesId'>
export type NominaId = Brand<string, 'NominaId'>
export type MesClave = Brand<string, 'MesClave'>            // 'YYYY-MM'

// ── Entidades ─────────────────────────────────────────────────────────────

export type TipoMovimiento = 'gasto' | 'ingreso' | 'transferencia'
export type FuenteMovimiento = 'manual' | 'import:caixabank'
export type TipoCategoria = 'gasto' | 'ingreso' | 'ambos'

export interface Movimiento {
  id: MovimientoId
  fecha: LocalDateString
  importe: number          // negativo = gasto, positivo = ingreso
  concepto: string
  categoria: CategoriaId
  subcategoria?: string
  tipo: TipoMovimiento
  fuente: FuenteMovimiento
  hash: MovimientoHash
  tags?: string[]
  notas?: string
}

export interface Categoria {
  id: CategoriaId
  nombre: string
  color: string            // hex
  icono?: string           // nombre Lucide en kebab-case
  tipo: TipoCategoria
  orden?: number
}

export interface NominaAncla {
  id: NominaId
  fecha: LocalDateString
  importe: number
  concepto: string
  movimientoId?: MovimientoId
}

export interface MesFinanciero {
  id: MesId
  nombre: string           // 'Febrero 2026'
  clave: MesClave          // 'YYYY-MM'
  inicio: LocalDateString
  fin: LocalDateString
  esEstimado?: boolean
}

export interface CuentaInfo {
  banco?: string
  saldoActual?: number
  fechaSaldo?: LocalDateString
}

export interface BudgetTemplate {
  [catId: string]: number  // tope mensual por defecto
}

export interface BudgetOverrides {
  [mesClave: string]: {
    [catId: string]: number
  }
}

// ── Estado global ─────────────────────────────────────────────────────────

export interface FinniData {
  schemaVersion: number
  movimientos: Movimiento[]
  categorias: Categoria[]
  nominasAncla: NominaAncla[]
  mesesPersonalizados: MesFinanciero[]
  budgetTemplate: BudgetTemplate
  budgetOverrides: BudgetOverrides
  cuenta: CuentaInfo
  meta: {
    creadoEn: string
    ultimaModificacion: string
  }
}

// ── UI state (efímero, no persiste) ───────────────────────────────────────

export interface FinniUI {
  mesSeleccionado: MesClave | null
  soundsEnabled: boolean
  importerOpen: boolean
}

// ── Derived / computed ────────────────────────────────────────────────────

export interface CategoriaStats {
  categoria: Categoria
  total: number
  porcentaje: number
  movimientos: Movimiento[]
}

export interface PresupuestoMes {
  catId: CategoriaId
  tope: number
  gastado: number
  porcentaje: number
  esOverride: boolean
}

export interface RunwayInfo {
  diasRestantes: number
  fechaAgotamiento: LocalDateString | null
  gastoDiarioMedio: number
  saldoActual: number
}

// ── Excel import ──────────────────────────────────────────────────────────

export interface MovimientoImportado {
  fecha: LocalDateString
  concepto: string
  importe: number
  categoriaBanco?: string
  subcategoriaBanco?: string
  hash: MovimientoHash
  esNuevo: boolean
}

export interface ImportPreview {
  nuevos: MovimientoImportado[]
  duplicados: MovimientoImportado[]
  saldoDetectado?: number
  fechaSaldo?: LocalDateString
  nominasCandidatas: NominaCandidata[]
}

export interface NominaCandidata {
  concepto: string
  fechas: LocalDateString[]
  importeMax: number
  seleccionada: boolean
}
