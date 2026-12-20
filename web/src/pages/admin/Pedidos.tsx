import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRightLeft, Eye, Pencil } from 'lucide-react'
import type { z } from 'zod'
import { supabase } from '../../lib/supabase'
import { bs, ESTADO_INFO, fechaHora, PAGO_LABEL, SIGUIENTES, type EstadoPedido, type Pedido } from '../../lib/types'
import { pedidoSchema } from '../../lib/validators'
import { buscador, soloDigitos, soloLetras, textoLibre } from '../../lib/inputs'
import { Alert, Card, Field, Modal, PageHeader, Spinner } from '../../components/ui'

const ACCION: Record<EstadoPedido, string> = {
  pendiente: '', confirmado: 'Confirmar pedido', en_preparacion: 'Pasar a preparación', entregado: 'Marcar como entregado', cancelado: 'Cancelar pedido',
}

const cerrado = (p: Pedido) => SIGUIENTES[p.estado].length === 0

type Datos = z.infer<typeof pedidoSchema>

function EditarDatos({ pedido, onClose, onCambio }: { pedido: Pedido; onClose: () => void; onCambio: () => void }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({
    resolver: zodResolver(pedidoSchema),
    defaultValues: { nombre: pedido.nombre_contacto, telefono: pedido.telefono_contacto, direccion: pedido.direccion_entrega, pago: pedido.modalidad_pago },
  })
  const guardar = async (d: Datos) => {
    setError('')
    const { error: e } = await supabase.rpc('editar_pedido', { p_id: pedido.id, p_nombre: d.nombre, p_telefono: d.telefono, p_direccion: d.direccion, p_pago: d.pago })
    if (e) setError(e.message); else onCambio()
  }
  return (
    <Modal titulo={`Editar ${pedido.codigo_seguimiento}`} onClose={onClose} alto={480}
      footer={<><button type="button" onClick={onClose} className="btn btn-ghost">Cancelar</button><button type="submit" form="form-editar-pedido" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? 'Guardando…' : 'Guardar'}</button></>}>
      <form id="form-editar-pedido" onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Cliente" error={errors.nombre}><input className="input" maxLength={120} {...soloLetras} {...register('nombre')} /></Field>
        <Field label="Celular" error={errors.telefono} hint="8 dígitos"><input type="tel" className="input" maxLength={8} {...soloDigitos} {...register('telefono')} /></Field>
        <Field label="Dirección de entrega" error={errors.direccion}><input className="input" maxLength={200} {...textoLibre} {...register('direccion')} /></Field>
        <Field label="Modalidad de pago" error={errors.pago}>
          <select className="input" {...register('pago')}>{(Object.keys(PAGO_LABEL) as (keyof typeof PAGO_LABEL)[]).map((m) => <option key={m} value={m}>{PAGO_LABEL[m]}</option>)}</select>
        </Field>
      </form>
    </Modal>
  )
}

function Detalle({ pedido, soloEstado, onClose, onCambio }: { pedido: Pedido; soloEstado?: boolean; onClose: () => void; onCambio: () => void }) {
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
    <Modal titulo={soloEstado ? `Cambiar estado · ${pedido.codigo_seguimiento}` : `Pedido ${pedido.codigo_seguimiento}`} onClose={onClose} alto={soloEstado ? 300 : 640}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cerrar</button>
        {SIGUIENTES[pedido.estado].map((s) => (
          <button key={s} disabled={trabajando} onClick={() => cambiar(s)} className={`btn ${s === 'cancelado' ? 'btn-peligro' : 'btn-primary'}`}>{ACCION[s]}</button>
        ))}
      </>}>
      {error && <Alert>{error}</Alert>}
      <div className="mb-4 flex items-center gap-3"><span className={`label ${ESTADO_INFO[pedido.estado].clase}`}>{ESTADO_INFO[pedido.estado].label}</span><span className="text-[13px] text-muted">{fechaHora(pedido.fecha_registro)}</span></div>
      {soloEstado ? <p className="text-[14px] text-muted">{pedido.nombre_contacto} · {bs(pedido.total)}. Elige la nueva etapa del pedido con los botones de abajo.</p> : <>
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
      </>}
    </Modal>
  )
}

export default function Pedidos() {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null)
  const [filtro, setFiltro] = useState<EstadoPedido | ''>('')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<{ id: string; modo: 'ver' | 'estado' | 'editar' } | null>(null)
  const cargar = useCallback(async () => {
    const { data } = await supabase.from('pedido').select('*, detalle_pedido(*, producto(nombre, codigo))').order('fecha_registro', { ascending: false })
    setPedidos((data ?? []) as Pedido[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const visibles = (pedidos ?? []).filter((p) => (!filtro || p.estado === filtro) && `${p.codigo_seguimiento} ${p.nombre_contacto}`.toLowerCase().includes(q.trim().toLowerCase()))
  const actual = pedidos?.find((p) => p.id === sel?.id)

  return (
    <div>
      <PageHeader titulo="Pedidos" crumbs={[{ label: 'Ventas' }, { label: 'Pedidos' }]} />
      <Card titulo="Pedidos recibidos" bloque={false}
        acciones={<>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar código o cliente" aria-label="Buscar" maxLength={60} {...buscador} className="input !h-[32px] !w-full !text-[13px] sm:!w-52" />
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as EstadoPedido | '')} aria-label="Filtrar por estado" className="input !h-[32px] !w-full !py-0 !text-[13px] sm:!w-44">
            <option value="">Todos los estados</option>
            {(Object.keys(ESTADO_INFO) as EstadoPedido[]).map((e) => <option key={e} value={e}>{ESTADO_INFO[e].label}</option>)}
          </select>
        </>}>
        {!pedidos ? <Spinner /> : (
          <div className="overflow-x-auto px-2 pb-5 sm:px-5">
            <table className="tabla">
              <thead><tr><th className="col-n">N°</th><th>Código</th><th className="hidden md:table-cell">Fecha</th><th className="hidden sm:table-cell">Cliente</th><th>Total</th><th>Estado</th><th className="text-right">Acciones</th></tr></thead>
              <tbody>
                {visibles.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-muted">No hay pedidos para mostrar.</td></tr>}
                {visibles.map((p, i) => (
                  <tr key={p.id}>
                    <td className="col-n">{i + 1}</td><td className="font-semibold">{p.codigo_seguimiento}</td>
                    <td className="hidden md:table-cell">{fechaHora(p.fecha_registro)}</td>
                    <td className="hidden sm:table-cell">{p.nombre_contacto}</td>
                    <td className="whitespace-nowrap">{bs(p.total)}</td>
                    <td><span className={`label ${ESTADO_INFO[p.estado].clase}`}>{ESTADO_INFO[p.estado].label}</span></td>
                    <td><div className="flex justify-end gap-2">
                      <button className="btn btn-icon btn-icon-edit" onClick={() => setSel({ id: p.id, modo: 'ver' })} aria-label={`Ver ${p.codigo_seguimiento}`} title="Ver detalle"><Eye size={15} /></button>
                      <button className="btn btn-icon btn-icon-ok" disabled={cerrado(p)} onClick={() => setSel({ id: p.id, modo: 'estado' })} aria-label={`Cambiar estado de ${p.codigo_seguimiento}`} title={cerrado(p) ? 'Pedido finalizado' : 'Cambiar estado'}><ArrowRightLeft size={15} /></button>
                      <button className="btn btn-icon btn-icon-off" disabled={cerrado(p)} onClick={() => setSel({ id: p.id, modo: 'editar' })} aria-label={`Editar datos de ${p.codigo_seguimiento}`} title={cerrado(p) ? 'Pedido finalizado' : 'Editar datos'}><Pencil size={15} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {actual && sel?.modo === 'editar' && <EditarDatos pedido={actual} onClose={() => setSel(null)} onCambio={() => { setSel(null); void cargar() }} />}
      {actual && sel?.modo !== 'editar' && <Detalle pedido={actual} soloEstado={sel?.modo === 'estado'} onClose={() => setSel(null)} onCambio={() => { setSel(sel?.modo === 'estado' ? null : sel); void cargar() }} />}
    </div>
  )
}
