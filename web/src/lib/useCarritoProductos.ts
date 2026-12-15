import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { disponible, type Producto } from './types'
import { useCart } from '../cart/CartContext'

export interface LineaDetallada { producto: Producto; cantidad: number; ok: boolean; subtotal: number }

/** Carga los datos vigentes (precio, stock, estado) de los productos del carrito. */
export function useCarritoProductos() {
  const { lineas } = useCart()
  const [productos, setProductos] = useState<Record<string, Producto>>({})
  const [cargando, setCargando] = useState(true)
  const ids = lineas.map((l) => l.id).sort().join(',')

  useEffect(() => {
    let vigente = true
    const lista = ids ? ids.split(',') : []
    if (lista.length === 0) { setProductos({}); setCargando(false); return }
    supabase.from('producto').select('*, categoria(nombre, estado)').in('id', lista).then(({ data }) => {
      if (!vigente) return
      setProductos(Object.fromEntries(((data ?? []) as Producto[]).map((p) => [p.id, p])))
      setCargando(false)
    })
    return () => { vigente = false }
  }, [ids])

  const detalladas: LineaDetallada[] = lineas.flatMap((l) => {
    const p = productos[l.id]
    if (!p) return []
    const ok = disponible(p) && p.categoria?.estado !== false
    const cantidad = ok ? Math.min(l.cantidad, p.stock) : l.cantidad
    return [{ producto: p, cantidad, ok, subtotal: ok ? cantidad * p.precio_unitario : 0 }]
  })
  const total = detalladas.reduce((s, l) => s + l.subtotal, 0)
  const hayNoDisponibles = detalladas.some((l) => !l.ok) || detalladas.length !== lineas.length
  return { detalladas, total, cargando, hayNoDisponibles }
}
