import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { bs, disponible, type Producto } from '../lib/types'

export default function ProductoCard({ p }: { p: Producto }) {
  const ok = disponible(p)
  return (
    <Link to={`/producto/${p.id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-square bg-choco-50">
        {p.fotografia
          ? <img src={p.fotografia} alt={p.nombre} loading="lazy" className={`h-full w-full object-cover ${ok ? '' : 'opacity-50 grayscale'}`} />
          : <div className="flex h-full items-center justify-center text-sm text-choco-400">Sin fotografía</div>}
        {p.destacado && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-miel-400 px-2 py-0.5 text-xs font-bold text-choco-900"><Star size={12} />Destacado</span>}
        {!ok && <span className="absolute right-2 top-2 rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">No disponible</span>}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <span className="text-xs font-semibold uppercase text-choco-400">{p.categoria?.nombre}</span>
        <h3 className="font-bold text-choco-800 group-hover:text-choco-600">{p.nombre}</h3>
        <span className="text-sm text-slate-500">{p.presentacion}</span>
        <span className="mt-auto pt-2 text-lg font-bold text-choco-700">{bs(p.precio_unitario)}</span>
      </div>
    </Link>
  )
}
