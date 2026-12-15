import { useEffect, useState } from 'react'
import { AlertTriangle, Clock, PackageX, Package, Tags } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Producto } from '../../lib/types'
import { Card, PageHeader } from '../../components/ui'

export default function Dashboard() {
  const [n, setN] = useState({ productos: 0, categorias: 0, agotados: 0 })
  const [bajos, setBajos] = useState<Producto[]>([])
  const [hora, setHora] = useState('')
  useEffect(() => {
    void (async () => {
      const [c, todos] = await Promise.all([
        supabase.from('categoria').select('id', { count: 'exact', head: true }).eq('estado', true),
        supabase.from('producto').select('*').eq('estado', true),
      ])
      const p = (todos.data ?? []) as Producto[]
      setN({ productos: p.length, categorias: c.count ?? 0, agotados: p.filter((x) => x.stock === 0).length })
      setBajos(p.filter((x) => x.stock <= x.stock_minimo).sort((a, b) => a.stock - b.stock))
      setHora(new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }))
    })()
  }, [])
  const tarjetas = [
    { t: 'Productos activos', v: n.productos, icon: Package, c: 'bg-c-aviso' },
    { t: 'Categorías activas', v: n.categorias, icon: Tags, c: 'bg-c-ok' },
    { t: 'Con stock bajo', v: bajos.length, icon: AlertTriangle, c: 'bg-c-peligro' },
    { t: 'Agotados', v: n.agotados, icon: PackageX, c: 'bg-c-info' },
  ]
  return (
    <div>
      <PageHeader titulo="Panel" sub="Resumen general del catálogo e inventario" crumbs={[{ label: 'Panel' }]} />
      <div className="mb-[30px] grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {tarjetas.map(({ t, v, icon: Icon, c }) => (
          <div key={t} className={`overflow-hidden rounded-[5px] text-white shadow-[0_1px_20px_0_rgba(69,90,100,.08)] ${c}`}>
            <div className="flex items-center justify-between px-5 py-4">
              <div><p className="text-[26px] font-semibold leading-tight">{v}</p><p className="text-[14px] opacity-90">{t}</p></div>
              <Icon size={34} className="opacity-80" />
            </div>
            <div className="flex items-center gap-2 border-t border-white/90 px-5 py-2.5 text-[14px]"><Clock size={14} />actualizado : {hora}</div>
          </div>
        ))}
      </div>
      <Card titulo="Productos con stock bajo" sub="Productos cuyo stock actual es menor o igual a su stock mínimo" bloque={false}>
        <div className="overflow-x-auto px-2 pb-5 sm:px-5">
          {bajos.length === 0 ? <p className="py-4 text-[14px] text-muted">No hay alertas activas.</p> : (
            <table className="tabla">
              <thead><tr><th>Código</th><th>Producto</th><th>Stock</th><th>Mínimo</th><th>Estado</th></tr></thead>
              <tbody>
                {bajos.map((p) => (
                  <tr key={p.id}><td className="font-semibold">{p.codigo}</td><td>{p.nombre}</td><td>{p.stock}</td><td>{p.stock_minimo}</td>
                    <td><span className={`label ${p.stock === 0 ? 'label-peligro' : 'label-aviso'}`}>{p.stock === 0 ? 'Agotado' : 'Stock bajo'}</span></td></tr>
                ))}
              </tbody>
            </table>
          )}
          <Link to="/admin/productos" className="mt-3 inline-block text-[13px] font-semibold text-brand">Ir a productos →</Link>
        </div>
      </Card>
    </div>
  )
}
