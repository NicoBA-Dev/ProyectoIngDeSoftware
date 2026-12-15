import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { bs, disponible, type Producto } from '../lib/types'
import { Alert, Card, PageHeader, Spinner } from '../components/ui'
import { useCart } from '../cart/CartContext'
import Cantidad from '../components/Cantidad'

export default function ProductoDetalle() {
  const { id } = useParams()
  const [p, setP] = useState<Producto | null | undefined>(undefined)
  const { agregar, lineas } = useCart()
  const [cant, setCant] = useState(1)
  const [agregado, setAgregado] = useState(false)
  useEffect(() => {
    supabase.from('producto').select('*, categoria(nombre, estado)').eq('id', id ?? '').eq('estado', true).maybeSingle()
      .then(({ data }) => setP((data as Producto | null) ?? null))
  }, [id])

  if (p === undefined) return <Spinner />
  if (p === null) return <div className="card p-10 text-center">Producto no encontrado. <Link className="font-semibold text-brand" to="/">Volver al catálogo</Link></div>
  const ok = disponible(p)
  const enCarrito = lineas.find((l) => l.id === p.id)?.cantidad ?? 0
  const restante = p.stock - enCarrito
  const añadir = () => { agregar(p.id, cant, p.stock); setAgregado(true); setCant(1) }
  return (
    <div>
      <PageHeader titulo={p.nombre} sub={`${p.categoria?.nombre ?? ''} · Código ${p.codigo}`} crumbs={[{ label: 'Catálogo', to: '/' }, { label: p.nombre }]} />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card !mb-0 overflow-hidden">
          <div className="aspect-square bg-[#f1ece8]">
            {p.fotografia ? <img src={p.fotografia} alt={p.nombre} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-muted">Sin fotografía</div>}
          </div>
        </div>
        <div>
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[28px] font-semibold text-brand">{bs(p.precio_unitario)}</span>
              <span className={`label ${ok ? 'label-ok' : 'label-peligro'}`}>{ok ? 'Disponible' : 'No disponible'}</span>
            </div>
            <p className="mb-5 text-[14px] text-[#555]">{p.descripcion}</p>
            <dl className="space-y-3 text-[14px]">
              <div><dt className="font-semibold text-ink">Presentación</dt><dd className="text-[#555]">{p.presentacion}</dd></div>
              <div><dt className="font-semibold text-ink">Ingredientes</dt><dd className="text-[#555]">{p.ingredientes}</dd></div>
              <div><dt className="font-semibold text-ink">Vida útil</dt><dd className="text-[#555]">{p.vida_util}</dd></div>
            </dl>
            {ok ? (
              <div className="mt-6 space-y-3">
                {agregado && <Alert tipo="ok">Producto agregado al carrito. <Link to="/carrito" className="font-semibold underline">Ver carrito</Link></Alert>}
                {restante <= 0 ? <Alert tipo="info">Ya tienes en tu carrito todas las unidades disponibles.</Alert> : (
                  <div className="flex flex-wrap items-center gap-3">
                    <Cantidad valor={Math.min(cant, restante)} max={restante} onChange={setCant} etiqueta={p.nombre} />
                    <button className="btn btn-primary flex-1" onClick={añadir}>Agregar al carrito</button>
                  </div>
                )}
                <p className="text-xs text-muted">Unidades disponibles: {p.stock}</p>
              </div>
            ) : <button className="btn btn-primary btn-block mt-6" disabled>No disponible</button>}
          </Card>
        </div>
      </div>
    </div>
  )
}
