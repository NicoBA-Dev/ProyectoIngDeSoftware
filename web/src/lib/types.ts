export type Rol = 'cliente' | 'encargado' | 'administrador'

export interface Perfil {
  id: string
  nombres: string
  apellidos: string
  correo: string
  telefono: string | null
  direccion: string | null
  rol: Rol
  estado: boolean
}

export interface Categoria {
  id: string
  nombre: string
  descripcion: string | null
  estado: boolean
}

export interface Producto {
  id: string
  codigo: string
  nombre: string
  categoria_id: string
  presentacion: string
  precio_unitario: number
  descripcion: string
  ingredientes: string
  vida_util: string
  fotografia: string | null
  stock: number
  stock_minimo: number
  estado: boolean
  destacado: boolean
  categoria?: { nombre: string; estado: boolean } | null
}

export const disponible = (p: Producto) => p.estado && p.stock > 0
export const bs = (n: number) => `Bs ${Number(n).toFixed(2)}`

export type EstadoPedido = 'pendiente' | 'confirmado' | 'en_preparacion' | 'entregado' | 'cancelado'
export type ModalidadPago = 'efectivo' | 'transferencia'

export const ESTADO_INFO: Record<EstadoPedido, { label: string; clase: string }> = {
  pendiente: { label: 'Pendiente', clase: 'label-aviso' },
  confirmado: { label: 'Confirmado', clase: 'label-info' },
  en_preparacion: { label: 'En preparación', clase: 'label-brand' },
  entregado: { label: 'Entregado', clase: 'label-ok' },
  cancelado: { label: 'Cancelado', clase: 'label-peligro' },
}
// Transiciones permitidas (se validan también en la base de datos)
export const SIGUIENTES: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['en_preparacion', 'cancelado'],
  en_preparacion: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
}
export const PAGO_LABEL: Record<ModalidadPago, string> = { efectivo: 'Efectivo contra entrega', transferencia: 'Transferencia coordinada' }

export interface DetallePedido { id: string; producto_id: string; cantidad: number; precio_unitario: number; subtotal: number; producto?: { nombre: string; codigo: string } | null }
export interface Pedido {
  id: string; codigo_seguimiento: string; cliente_id: string; fecha_registro: string
  nombre_contacto: string; telefono_contacto: string; direccion_entrega: string
  modalidad_pago: ModalidadPago; estado: EstadoPedido; total: number; stock_descontado: boolean
  detalle_pedido?: DetallePedido[]
}
export const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-BO', { dateStyle: 'medium', timeStyle: 'short' })
