import { buscador } from '../lib/inputs'
import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Categoria, Producto } from '../lib/types'
import ProductoCard from '../components/ProductoCard'
import { Alert, Card, PageHeader, Spinner } from '../components/ui'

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
    <div>
      <PageHeader titulo="Catálogo de productos" sub="Panes, galletas, queques, panetones y más, con disponibilidad actualizada" crumbs={[{ label: 'Catálogo' }]} />
      <Card bloque={false}>
        <div className="grid gap-3 p-5 md:grid-cols-[1fr_280px]">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto por nombre…" aria-label="Buscar producto" className="input !pl-9" maxLength={60} {...buscador} />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrar por categoría" className="input">
            <option value="">Todas las categorías</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </div>
      </Card>
      {error && <Alert>{error}</Alert>}
      {cargando ? <Spinner /> : productos.length === 0 ? (
        <div className="card p-10 text-center text-muted">No encontramos productos con ese criterio.</div>
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">{productos.map((p) => <ProductoCard key={p.id} p={p} />)}</div>
      )}
    </div>
  )
}
