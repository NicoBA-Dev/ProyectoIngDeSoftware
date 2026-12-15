import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { bs, disponible, type Producto } from '../lib/types'
import { Spinner } from '../components/ui'

export default function ProductoDetalle() {
  const { id } = useParams()
  const [p, setP] = useState<Producto | null | undefined>(undefined)
  useEffect(() => {
    supabase.from('producto').select('*, categoria(nombre, estado)').eq('id', id ?? '').eq('estado', true).maybeSingle()
      .then(({ data }) => setP((data as Producto | null) ?? null))
  }, [id])

  if (p === undefined) return <Spinner />
  if (p === null) return <div className="card p-10 text-center">Producto no encontrado. <Link className="font-semibold text-choco-600 underline" to="/">Volver al catálogo</Link></div>
  const ok = disponible(p)
  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-choco-600"><ArrowLeft size={16} />Volver al catálogo</Link>
      <div className="card grid gap-6 p-5 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded bg-choco-50">
          {p.fotografia ? <img src={p.fotografia} alt={p.nombre} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-choco-400">Sin fotografía</div>}
        </div>
        <div className="space-y-3">
          <span className="text-xs font-semibold uppercase text-choco-400">{p.categoria?.nombre} · Cód. {p.codigo}</span>
          <h1 className="text-2xl font-bold text-choco-800">{p.nombre}</h1>
          <p className="text-3xl font-bold text-choco-700">{bs(p.precio_unitario)}</p>
          <span className={`inline-block rounded px-2 py-1 text-xs font-bold ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{ok ? 'Disponible' : 'No disponible'}</span>
          <p className="text-slate-700">{p.descripcion}</p>
          <dl className="space-y-2 text-sm">
            <div><dt className="font-semibold text-choco-800">Presentación</dt><dd>{p.presentacion}</dd></div>
            <div><dt className="font-semibold text-choco-800">Ingredientes</dt><dd>{p.ingredientes}</dd></div>
            <div><dt className="font-semibold text-choco-800">Vida útil</dt><dd>{p.vida_util}</dd></div>
          </dl>
          <button className="btn-accent w-full" disabled>{ok ? 'Agregar al carrito (próximamente)' : 'No disponible'}</button>
        </div>
      </div>
    </div>
  )
}
