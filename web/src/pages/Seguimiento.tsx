import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Check, Search, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { bs, ESTADO_INFO, fechaHora, type EstadoPedido } from '../lib/types'
import { codigoProducto } from '../lib/inputs'
import { Alert, Card, PageHeader, Spinner } from '../components/ui'

interface Consulta {
  codigo: string; estado: EstadoPedido; fecha_registro: string; total: number
  detalle: { nombre: string; cantidad: number; precio_unitario: number; subtotal: number }[]
}
const PASOS: EstadoPedido[] = ['pendiente', 'confirmado', 'en_preparacion', 'entregado']

export default function Seguimiento() {
  const { codigo: codigoUrl } = useParams()
  const nav = useNavigate()
  const { state } = useLocation() as { state: { nuevo?: boolean } | null }
  const [texto, setTexto] = useState(codigoUrl ?? '')
  const [res, setRes] = useState<Consulta | null | undefined>(undefined)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const buscar = useCallback(async (c: string) => {
    setCargando(true); setError('')
    const { data, error: e } = await supabase.rpc('consultar_pedido', { p_codigo: c })
    if (e) setError('No se pudo consultar el pedido. Intenta nuevamente.')
    setRes(e ? undefined : (data as Consulta | null))
    setCargando(false)
  }, [])
  useEffect(() => { if (codigoUrl) void buscar(codigoUrl) }, [codigoUrl, buscar])

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    const c = texto.trim().toUpperCase()
    if (c.length < 5) { setError('Ingresa el código completo de tu pedido (ej.: CEAB-XXXXXXXX)'); return }
    setError(''); nav(`/seguimiento/${c}`)
  }
  const idx = res ? PASOS.indexOf(res.estado) : -1

  return (
    <div>
      <PageHeader titulo="Seguimiento de pedido" sub="Consulta el estado de tu pedido con su código único" crumbs={[{ label: 'Seguimiento' }]} />
      {state?.nuevo && res && <Alert tipo="ok">¡Pedido registrado! Guarda tu código de seguimiento: <strong className="text-[16px]">{res.codigo}</strong>. Lo confirmaremos a la brevedad.</Alert>}
      <Card>
        <form onSubmit={enviar} className="flex flex-col gap-3 sm:flex-row" noValidate>
          <input value={texto} onChange={(e) => setTexto(e.target.value.toUpperCase())} maxLength={20} placeholder="Ej.: CEAB-7K2M9QXA" aria-label="Código de seguimiento" className="input uppercase" {...codigoProducto} />
          <button className="btn btn-primary sm:w-40"><Search size={15} />Consultar</button>
        </form>
        {error && <p role="alert" className="mt-2 text-xs font-semibold text-peligro">{error}</p>}
      </Card>
      {cargando ? <Spinner /> : res === null ? (
        <Alert tipo="info">No se encontraron registros para ese código. Verifica que esté bien escrito.</Alert>
      ) : res ? (
        <>
          <Card titulo={`Pedido ${res.codigo}`} sub={`Registrado el ${fechaHora(res.fecha_registro)}`} acciones={<span className={`label ${ESTADO_INFO[res.estado].clase}`}>{ESTADO_INFO[res.estado].label}</span>}>
            {res.estado === 'cancelado' ? (
              <p className="flex items-center gap-2 text-[14px] text-peligro"><X size={16} />Este pedido fue cancelado.</p>
            ) : (
              <ol className="grid grid-cols-4 gap-2 text-center text-[12px] sm:text-[13px]">
                {PASOS.map((p, i) => (
                  <li key={p}>
                    <div className={`mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full ${i <= idx ? 'bg-ok text-white' : 'bg-[#e9ecef] text-muted'}`}>{i <= idx ? <Check size={15} /> : i + 1}</div>
                    <span className={i <= idx ? 'font-semibold text-ink' : 'text-muted'}>{ESTADO_INFO[p].label}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <Card titulo="Resumen de productos" bloque={false}>
            <div className="overflow-x-auto px-2 pb-5 sm:px-5">
              <table className="tabla">
                <thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
                <tbody>{res.detalle.map((d) => <tr key={d.nombre}><td>{d.nombre}</td><td>{d.cantidad}</td><td className="whitespace-nowrap">{bs(d.precio_unitario)}</td><td className="whitespace-nowrap">{bs(d.subtotal)}</td></tr>)}</tbody>
              </table>
              <p className="mt-3 text-right text-[16px] font-semibold text-ink">Total: <span className="text-brand">{bs(res.total)}</span></p>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  )
}
