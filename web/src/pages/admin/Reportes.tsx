import { useState } from 'react'
import { BarChart3, CheckCircle2, ClipboardList, Coins, Search, XCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { bs, ESTADO_INFO, type EstadoPedido } from '../../lib/types'
import { Alert, Card, PageHeader, Spinner } from '../../components/ui'

interface Reporte {
  inicio: string; fin: string; total_pedidos: number; monto_total: number
  por_estado: Record<EstadoPedido, number>
  mas_solicitados: { codigo: string; nombre: string; unidades: number; monto: number }[]
  alertas_stock: { codigo: string; nombre: string; categoria: string; stock: number; stock_minimo: number }[]
}

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const hoy = iso(new Date())
const hace30 = iso(new Date(Date.now() - 30 * 86400000))
const fmt = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('es-BO', { dateStyle: 'medium' })
const COLOR: Record<EstadoPedido, string> = { pendiente: '#fe9365', confirmado: '#01a9ac', en_preparacion: '#b9651f', entregado: '#0ac282', cancelado: '#fe5d70' }

export default function Reportes() {
  const [inicio, setInicio] = useState(hace30)
  const [fin, setFin] = useState(hoy)
  const [rep, setRep] = useState<Reporte | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const generar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inicio || !fin) { setError('Selecciona la fecha inicial y la final'); return }
    if (inicio > fin) { setError('La fecha inicial no puede ser posterior a la final'); return }
    if (fin > hoy) { setError('La fecha final no puede ser futura'); return }
    setError(''); setCargando(true)
    const { data, error: er } = await supabase.rpc('reporte_comercial', { p_inicio: inicio, p_fin: fin })
    setCargando(false)
    if (er) { setError(er.message); return }
    setRep(data as Reporte)
  }

  const maxUnid = Math.max(1, ...(rep?.mas_solicitados.map((m) => m.unidades) ?? [1]))
  const tarjetas = rep ? [
    { t: 'Pedidos recibidos', v: String(rep.total_pedidos), icon: ClipboardList, c: 'bg-c-aviso' },
    { t: 'Monto estimado de ventas', v: bs(rep.monto_total), icon: Coins, c: 'bg-c-ok' },
    { t: 'Entregados', v: String(rep.por_estado.entregado), icon: CheckCircle2, c: 'bg-c-info' },
    { t: 'Cancelados', v: String(rep.por_estado.cancelado), icon: XCircle, c: 'bg-c-peligro' },
  ] : []

  return (
    <div>
      <PageHeader titulo="Reportes" crumbs={[{ label: 'Administración' }, { label: 'Reportes' }]} />
      <Card titulo="Rango de fechas">
        <form onSubmit={generar} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1"><span className="mb-1.5 block text-[14px] font-semibold text-ink">Desde</span><input type="date" className="input" value={inicio} max={fin || hoy} onChange={(e) => setInicio(e.target.value)} /></label>
          <label className="block flex-1"><span className="mb-1.5 block text-[14px] font-semibold text-ink">Hasta</span><input type="date" className="input" value={fin} min={inicio} max={hoy} onChange={(e) => setFin(e.target.value)} /></label>
          <button className="btn btn-primary sm:w-48" disabled={cargando}><Search size={15} />{cargando ? 'Generando…' : 'Generar reporte'}</button>
        </form>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      </Card>

      {cargando && <Spinner />}
      {rep && !cargando && (
        <>
          <p className="mb-4 text-[13px] text-muted">Resultados del {fmt(rep.inicio)} al {fmt(rep.fin)}. El monto considera pedidos confirmados, en preparación y entregados.</p>
          <div className="mb-[30px] grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {tarjetas.map(({ t, v, icon: Icon, c }) => (
              <div key={t} className={`flex items-center justify-between rounded-[5px] px-5 py-5 text-white shadow-[0_1px_20px_0_rgba(69,90,100,.08)] ${c}`}>
                <div><p className="text-[24px] font-semibold leading-tight">{v}</p><p className="text-[14px] opacity-90">{t}</p></div><Icon size={32} className="opacity-80" />
              </div>
            ))}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Card titulo="Pedidos por estado">
              <ul className="space-y-3">
                {(Object.keys(ESTADO_INFO) as EstadoPedido[]).map((e) => {
                  const n = rep.por_estado[e]; const pct = rep.total_pedidos ? (n / rep.total_pedidos) * 100 : 0
                  return (
                    <li key={e}>
                      <div className="mb-1 flex justify-between text-[13px]"><span className="font-semibold text-ink">{ESTADO_INFO[e].label}</span><span>{n}</span></div>
                      <div className="h-2 rounded-full bg-[#eceff1]"><div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, background: COLOR[e] }} /></div>
                    </li>
                  )
                })}
              </ul>
            </Card>
            <Card titulo="Productos más solicitados" sub="Excluye pedidos cancelados" bloque={false}>
              <div className="overflow-x-auto px-2 pb-5 sm:px-5">
                {rep.mas_solicitados.length === 0 ? <p className="py-4 text-[14px] text-muted">No hubo pedidos en este rango.</p> : (
                  <table className="tabla">
                    <thead><tr><th className="col-n">N°</th><th>Producto</th><th>Unidades</th><th className="text-right">Monto</th></tr></thead>
                    <tbody>{rep.mas_solicitados.map((m, i) => (
                      <tr key={m.codigo}><td className="col-n">{i + 1}</td><td><p className="font-semibold">{m.nombre}</p><div className="mt-1 h-1.5 rounded-full bg-[#eceff1]"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${(m.unidades / maxUnid) * 100}%` }} /></div></td><td>{m.unidades}</td><td className="whitespace-nowrap text-right">{bs(m.monto)}</td></tr>
                    ))}</tbody>
                  </table>
                )}
              </div>
            </Card>
          </div>
          <Card titulo="Alertas de stock bajo" bloque={false}>
            <div className="overflow-x-auto px-2 pb-5 sm:px-5">
              {rep.alertas_stock.length === 0 ? <p className="flex items-center gap-2 py-4 text-[14px] text-[#087c54]"><BarChart3 size={16} />No existen alertas activas: todos los productos superan su stock mínimo.</p> : (
                <table className="tabla">
                  <thead><tr><th className="col-n">N°</th><th>Código</th><th>Producto</th><th className="hidden sm:table-cell">Categoría</th><th>Stock</th><th>Mínimo</th><th>Estado</th></tr></thead>
                  <tbody>{rep.alertas_stock.map((a, i) => (
                    <tr key={a.codigo}><td className="col-n">{i + 1}</td><td className="font-semibold">{a.codigo}</td><td>{a.nombre}</td><td className="hidden sm:table-cell">{a.categoria}</td><td>{a.stock}</td><td>{a.stock_minimo}</td>
                      <td><span className={`label ${a.stock === 0 ? 'label-peligro' : 'label-aviso'}`}>{a.stock === 0 ? 'Agotado' : 'Stock bajo'}</span></td></tr>
                  ))}</tbody>
                </table>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
