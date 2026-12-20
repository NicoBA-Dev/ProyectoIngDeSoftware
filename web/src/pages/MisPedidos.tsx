import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { bs, ESTADO_INFO, fechaHora, type Pedido } from '../lib/types'
import { Alert, Card, PageHeader, Spinner } from '../components/ui'

export default function MisPedidos() {
  const { perfil, cargando: authCargando } = useAuth()
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null)
  const [error, setError] = useState('')
  const cargar = useCallback(async () => {
    const { data } = await supabase.from('pedido').select('*').order('fecha_registro', { ascending: false })
    setPedidos((data ?? []) as Pedido[])
  }, [])
  useEffect(() => { if (perfil) void cargar() }, [perfil, cargar])

  if (authCargando) return <Spinner />
  if (!perfil) return <Navigate to="/login" replace state={{ from: '/mis-pedidos' }} />

  const cancelar = async (p: Pedido) => {
    if (!window.confirm(`¿Cancelar el pedido ${p.codigo_seguimiento}?`)) return
    const { error: e } = await supabase.rpc('cambiar_estado_pedido', { p_id: p.id, p_nuevo: 'cancelado' })
    if (e) setError(e.message); else { setError(''); void cargar() }
  }

  return (
    <div>
      <PageHeader titulo="Mis pedidos" crumbs={[{ label: 'Mis pedidos' }]} />
      {error && <Alert>{error}</Alert>}
      <Card bloque={false}>
        {!pedidos ? <Spinner /> : pedidos.length === 0 ? (
          <p className="p-8 text-center text-muted">Aún no tienes pedidos. <Link to="/" className="font-semibold text-brand">Ver catálogo</Link></p>
        ) : (
          <div className="overflow-x-auto p-2 sm:p-5">
            <table className="tabla">
              <thead><tr><th className="col-n">N°</th><th>Código</th><th className="hidden sm:table-cell">Fecha</th><th>Total</th><th>Estado</th><th className="text-right">Acciones</th></tr></thead>
              <tbody>
                {pedidos.map((p, i) => (
                  <tr key={p.id}>
                    <td className="col-n">{i + 1}</td><td><Link to={`/seguimiento/${p.codigo_seguimiento}`} className="font-semibold text-brand hover:underline">{p.codigo_seguimiento}</Link></td>
                    <td className="hidden sm:table-cell">{fechaHora(p.fecha_registro)}</td>
                    <td className="whitespace-nowrap">{bs(p.total)}</td>
                    <td><span className={`label ${ESTADO_INFO[p.estado].clase}`}>{ESTADO_INFO[p.estado].label}</span></td>
                    <td><div className="flex justify-end">{p.estado === 'pendiente' && <button className="btn btn-peligro btn-sm" onClick={() => cancelar(p)}>Cancelar pedido</button>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
