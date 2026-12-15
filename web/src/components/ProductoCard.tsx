import { Link } from 'react-router-dom'
import { bs, disponible, type Producto } from '../lib/types'

export default function ProductoCard({ p }: { p: Producto }) {
  const ok = disponible(p)
  return (
    <Link to={`/producto/${p.id}`} className="card group !mb-0 flex flex-col overflow-hidden transition hover:shadow-[0_4px_24px_0_rgba(69,90,100,.18)]">
      <div className="relative aspect-[4/3] bg-[#f1ece8]">
        {p.fotografia
          ? <img src={p.fotografia} alt={p.nombre} loading="lazy" className={`h-full w-full object-cover ${ok ? '' : 'opacity-50 grayscale'}`} />
          : <div className="flex h-full items-center justify-center text-[13px] text-muted">Sin fotografía</div>}
        <div className="absolute left-2 top-2 flex gap-1">
          {p.destacado && <span className="label label-aviso">Destacado</span>}
          {!ok && <span className="label label-peligro">No disponible</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <span className="text-[12px] uppercase tracking-wide text-muted">{p.categoria?.nombre}</span>
        <h3 className="mt-0.5 text-[15px] font-semibold text-ink group-hover:text-brand">{p.nombre}</h3>
        <span className="text-[13px] text-muted">{p.presentacion}</span>
        <span className="mt-auto pt-3 text-[18px] font-semibold text-brand">{bs(p.precio_unitario)}</span>
      </div>
    </Link>
  )
}
