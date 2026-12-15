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
