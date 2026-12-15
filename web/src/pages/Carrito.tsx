import { Link, useNavigate } from 'react-router-dom'
import { ShoppingCart, Trash2 } from 'lucide-react'
import { useCart } from '../cart/CartContext'
import { useCarritoProductos } from '../lib/useCarritoProductos'
import { useAuth } from '../auth/AuthContext'
import { bs } from '../lib/types'
import { Alert, Card, PageHeader, Spinner } from '../components/ui'
import Cantidad from '../components/Cantidad'

export default function Carrito() {
  const { lineas, fijar, quitar, vaciar } = useCart()
  const { detalladas, total, cargando, hayNoDisponibles } = useCarritoProductos()
  const { perfil } = useAuth()
  const nav = useNavigate()

  if (cargando) return <Spinner />
  if (lineas.length === 0) {
    return (
      <div>
        <PageHeader titulo="Carrito de compras" crumbs={[{ label: 'Catálogo', to: '/' }, { label: 'Carrito' }]} />
        <div className="card p-10 text-center">
          <ShoppingCart size={40} className="mx-auto mb-3 text-muted" />
          <p className="mb-4 text-muted">Tu carrito está vacío.</p>
          <Link to="/" className="btn btn-primary">Ver catálogo</Link>
        </div>
      </div>
    )
  }
  const continuar = () => (perfil ? nav('/pedido/nuevo') : nav('/login', { state: { from: '/pedido/nuevo' } }))

  return (
    <div>
      <PageHeader titulo="Carrito de compras" sub="Paso 1 de 3 · Revisa tus productos" crumbs={[{ label: 'Catálogo', to: '/' }, { label: 'Carrito' }]} />
      {hayNoDisponibles && <Alert>Algunos productos ya no están disponibles. Quítalos del carrito para continuar.</Alert>}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <Card titulo="Productos" bloque={false} acciones={<button className="btn btn-peligro btn-sm" onClick={vaciar}><Trash2 size={14} />Vaciar carrito</button>}>
          <div className="overflow-x-auto px-2 pb-5 sm:px-5">
            <table className="tabla">
              <thead><tr><th>Producto</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th><th><span className="sr-only">Quitar</span></th></tr></thead>
              <tbody>
                {detalladas.map(({ producto: p, cantidad, ok, subtotal }) => (
                  <tr key={p.id} className={ok ? '' : 'bg-[#fff5f6]'}>
                    <td><Link to={`/producto/${p.id}`} className="font-semibold text-ink hover:text-brand">{p.nombre}</Link><p className="text-xs text-muted">{p.presentacion}</p>
                      {!ok && <span className="label label-peligro mt-1">No disponible</span>}</td>
                    <td className="whitespace-nowrap">{bs(p.precio_unitario)}</td>
                    <td>{ok ? <><Cantidad valor={cantidad} max={p.stock} onChange={(n) => fijar(p.id, n)} etiqueta={p.nombre} /><p className="mt-1 text-xs text-muted">Disponibles: {p.stock}</p></> : '—'}</td>
                    <td className="whitespace-nowrap font-semibold">{bs(subtotal)}</td>
                    <td><button className="btn btn-icon btn-icon-del" onClick={() => quitar(p.id)} aria-label={`Quitar ${p.nombre}`} title="Quitar"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card titulo="Resumen del pedido">
          <div className="flex items-center justify-between border-b border-line pb-3 text-[14px]"><span>Productos</span><span>{detalladas.reduce((s, l) => s + l.cantidad, 0)}</span></div>
          <div className="flex items-center justify-between py-3 text-[18px] font-semibold text-ink"><span>Total</span><span className="text-brand">{bs(total)}</span></div>
          <button className="btn btn-primary btn-block" disabled={hayNoDisponibles || total <= 0} onClick={continuar}>Realizar pedido</button>
          {!perfil && <p className="mt-3 text-center text-xs text-muted">Necesitas iniciar sesión para confirmar el pedido.</p>}
          <Link to="/" className="mt-3 block text-center text-[13px] font-semibold text-brand">Seguir comprando</Link>
        </Card>
      </div>
    </div>
  )
}
