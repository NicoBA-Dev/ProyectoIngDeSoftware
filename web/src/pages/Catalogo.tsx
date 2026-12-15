import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Categoria, Producto } from '../lib/types'
import ProductoCard from '../components/ProductoCard'
import { Alert, Spinner } from '../components/ui'

export default function Catalogo() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('categoria').select('*').eq('estado', true).order('nombre').then(({ data }) => setCategorias((data ?? []) as Categoria[]))
  }, [])

  // Búsqueda con pequeña espera para no consultar en cada tecla
  useEffect(() => { const t = setTimeout(() => setBusqueda(q.trim()), 300); return () => clearTimeout(t) }, [q])

  useEffect(() => {
    let vigente = true
    setCargando(true)
    let query = supabase.from('producto').select('*, categoria!inner(nombre, estado)').eq('estado', true).eq('categoria.estado', true).order('destacado', { ascending: false }).order('nombre')
    if (cat) query = query.eq('categoria_id', cat)
    if (busqueda) query = query.ilike('nombre', `%${busqueda.replace(/[%_]/g, '')}%`)
    query.then(({ data, error }) => {
      if (!vigente) return
      if (error) setError('No se pudo cargar el catálogo. Intenta nuevamente.'); else { setError(''); setProductos((data ?? []) as Producto[]) }
      setCargando(false)
    })
    return () => { vigente = false }
  }, [cat, busqueda])

  return (
    <div className="space-y-6">
      <section className="rounded-md bg-gradient-to-r from-choco-800 to-choco-600 p-6 text-white md:p-10">
        <h1 className="text-2xl font-bold md:text-4xl">Panes, galletas, queques y más</h1>
        <p className="mt-2 max-w-xl text-choco-100">Elaborados en Cochabamba. Mira el catálogo actualizado con disponibilidad real y haz tu pedido en línea.</p>
      </section>

      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto por nombre…" aria-label="Buscar producto" className="input !pl-9" maxLength={60} />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrar por categoría" className="input md:max-w-xs">
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      {error && <Alert>{error}</Alert>}
      {cargando ? <Spinner /> : productos.length === 0 ? (
        <div className="card p-10 text-center text-slate-500">No encontramos productos con ese criterio.</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{productos.map((p) => <ProductoCard key={p.id} p={p} />)}</div>
      )}
    </div>
  )
}
