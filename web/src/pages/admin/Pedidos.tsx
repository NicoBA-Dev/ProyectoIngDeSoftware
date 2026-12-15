import { useCallback, useEffect, useState } from 'react'
import { Eye } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { bs, ESTADO_INFO, fechaHora, PAGO_LABEL, SIGUIENTES, type EstadoPedido, type Pedido } from '../../lib/types'
import { Alert, Card, Modal, PageHeader, Spinner } from '../../components/ui'

const ACCION: Record<EstadoPedido, string> = {
  pendiente: '', confirmado: 'Confirmar pedido', en_preparacion: 'Pasar a preparación', entregado: 'Marcar como entregado', cancelado: 'Cancelar pedido',
}

function Detalle({ pedido, onClose, onCambio }: { pedido: Pedido; onClose: () => void; onCambio: () => void }) {
  const [error, setError] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const cambiar = async (nuevo: EstadoPedido) => {
    const aviso = nuevo === 'confirmado' ? 'Se descontará el stock de los productos del pedido.' : nuevo === 'cancelado' && pedido.stock_descontado ? 'Se repondrá el stock de los productos.' : ''
    if (!window.confirm(`¿${ACCION[nuevo]}? ${aviso}`)) return
    setTrabajando(true); setError('')
    const { error: e } = await supabase.rpc('cambiar_estado_pedido', { p_id: pedido.id, p_nuevo: nuevo })
    setTrabajando(false)
    if (e) setError(e.message); else onCambio()
  }
  return (
    <Modal titulo={`Pedido ${pedido.codigo_seguimiento}`} onClose={onClose} alto={640}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cerrar</button>
        {SIGUIENTES[pedido.estado].map((s) => (
          <button key={s} disabled={trabajando} onClick={() => cambiar(s)} className={`btn ${s === 'cancelado' ? 'btn-ghost !border-peligro !text-peligro' : 'btn-primary'}`}>{ACCION[s]}</button>
        ))}
      </>}>
      {error && <Alert>{error}</Alert>}
      <div className="mb-4 flex items-center gap-3"><span className={`label ${ESTADO_INFO[pedido.estado].clase}`}>{ESTADO_INFO[pedido.estado].label}</span><span className="text-[13px] text-muted">{fechaHora(pedido.fecha_registro)}</span></div>
      <dl className="mb-5 grid gap-3 text-[14px] sm:grid-cols-2">
        <div><dt className="font-semibold text-ink">Cliente</dt><dd>{pedido.nombre_contacto}</dd></div>
        <div><dt className="font-semibold text-ink">Teléfono</dt><dd><a href={`tel:${pedido.telefono_contacto}`} className="text-brand">{pedido.telefono_contacto}</a></dd></div>
        <div className="sm:col-span-2"><dt className="font-semibold text-ink">Dirección de entrega</dt><dd>{pedido.direccion_entrega}</dd></div>
        <div><dt className="font-semibold text-ink">Modalidad de pago</dt><dd>{PAGO_LABEL[pedido.modalidad_pago]}</dd></div>
        <div><dt className="font-semibold text-ink">Stock</dt><dd>{pedido.stock_descontado ? 'Descontado' : 'Sin descontar'}</dd></div>
      </dl>
      <table className="tabla">
        <thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
        <tbody>{pedido.detalle_pedido?.map((d) => <tr key={d.id}><td>{d.producto?.nombre}<p className="text-xs text-muted">{d.producto?.codigo}</p></td><td>{d.cantidad}</td><td className="whitespace-nowrap">{bs(d.precio_unitario)}</td><td className="whitespace-nowrap">{bs(d.subtotal)}</td></tr>)}</tbody>
      </table>
      <p className="mt-3 text-right text-[16px] font-semibold text-ink">Total: <span className="text-brand">{bs(pedido.total)}</span></p>
    </Modal>
  )
}

export default function Pedidos() {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null)
  const [filtro, setFiltro] = useState<EstadoPedido | ''>('')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  const cargar = useCallback(async () => {
    const { data } = await supabase.from('pedido').select('*, detalle_pedido(*, producto(nombre, codigo))').order('fecha_registro', { ascending: false })
    setPedidos((data ?? []) as Pedido[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const visibles = (pedidos ?? []).filter((p) => (!filtro || p.estado === filtro) && `${p.codigo_seguimiento} ${p.nombre_contacto}`.toLowerCase().includes(q.trim().toLowerCase()))
  const actual = pedidos?.find((p) => p.id === sel)

  return (
    <div>
      <PageHeader titulo="Pedidos" sub="Revisa los pedidos recibidos y actualiza su estado" crumbs={[{ label: 'Ventas' }, { label: 'Pedidos' }]} />
      <Card titulo="Pedidos recibidos" bloque={false}
        acciones={<>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar código o cliente" aria-label="Buscar" className="input !h-[32px] !w-full !text-[13px] sm:!w-52" />
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as EstadoPedido | '')} aria-label="Filtrar por estado" className="input !h-[32px] !w-full !py-0 !text-[13px] sm:!w-44">
            <option value="">Todos los estados</option>
            {(Object.keys(ESTADO_INFO) as EstadoPedido[]).map((e) => <option key={e} value={e}>{ESTADO_INFO[e].label}</option>)}
          </select>
        </>}>
        {!pedidos ? <Spinner /> : (
          <div className="overflow-x-auto px-2 pb-5 sm:px-5">
            <table className="tabla">
              <thead><tr><th>Código</th><th className="hidden md:table-cell">Fecha</th><th className="hidden sm:table-cell">Cliente</th><th>Total</th><th>Estado</th><th className="text-right">Ver</th></tr></thead>
              <tbody>
                {visibles.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-muted">No hay pedidos para mostrar.</td></tr>}
                {visibles.map((p) => (
                  <tr key={p.id}>
                    <td className="font-semibold">{p.codigo_seguimiento}</td>
                    <td className="hidden md:table-cell">{fechaHora(p.fecha_registro)}</td>
                    <td className="hidden sm:table-cell">{p.nombre_contacto}</td>
                    <td className="whitespace-nowrap">{bs(p.total)}</td>
                    <td><span className={`label ${ESTADO_INFO[p.estado].clase}`}>{ESTADO_INFO[p.estado].label}</span></td>
                    <td><div className="flex justify-end"><button className="btn btn-ghost btn-sm" onClick={() => setSel(p.id)} aria-label={`Ver ${p.codigo_seguimiento}`}><Eye size={13} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {actual && <Detalle pedido={actual} onClose={() => setSel(null)} onCambio={() => { void cargar() }} />}
    </div>
  )
}
