import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export interface LineaCarrito { id: string; cantidad: number }
interface CartCtx {
  lineas: LineaCarrito[]
  cantidadTotal: number
  agregar: (id: string, cantidad: number, max: number) => void
  fijar: (id: string, cantidad: number) => void
  quitar: (id: string) => void
  vaciar: () => void
}

const Ctx = createContext<CartCtx | null>(null)
const CLAVE = 'ceab_carrito_v1'

function leer(): LineaCarrito[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]')
    return Array.isArray(v) ? v.filter((l) => typeof l?.id === 'string' && Number.isInteger(l?.cantidad) && l.cantidad > 0) : []
  } catch { return [] }
}

/** El carrito vive en el navegador (se conserva al recargar); el stock se valida en el servidor al registrar el pedido. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [lineas, setLineas] = useState<LineaCarrito[]>(leer)
  useEffect(() => { localStorage.setItem(CLAVE, JSON.stringify(lineas)) }, [lineas])

  const agregar = useCallback((id: string, cantidad: number, max: number) => {
    setLineas((prev) => {
      const actual = prev.find((l) => l.id === id)
      const nueva = Math.min(max, (actual?.cantidad ?? 0) + cantidad)
      return actual ? prev.map((l) => (l.id === id ? { ...l, cantidad: nueva } : l)) : [...prev, { id, cantidad: nueva }]
    })
  }, [])
  const fijar = useCallback((id: string, cantidad: number) => setLineas((p) => p.map((l) => (l.id === id ? { ...l, cantidad } : l))), [])
  const quitar = useCallback((id: string) => setLineas((p) => p.filter((l) => l.id !== id)), [])
  const vaciar = useCallback(() => setLineas([]), [])
  const cantidadTotal = useMemo(() => lineas.reduce((s, l) => s + l.cantidad, 0), [lineas])

  return <Ctx.Provider value={{ lineas, cantidadTotal, agregar, fijar, quitar, vaciar }}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCart debe usarse dentro de CartProvider')
  return c
}
