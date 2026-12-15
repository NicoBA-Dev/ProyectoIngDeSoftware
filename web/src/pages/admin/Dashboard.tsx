import { useEffect, useState } from 'react'
import { AlertTriangle, Package, Tags } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { Producto } from '../../lib/types'

export default function Dashboard() {
  const [n, setN] = useState({ productos: 0, categorias: 0 })
  const [bajos, setBajos] = useState<Producto[]>([])
  useEffect(() => {
    void (async () => {
      const [p, c, todos] = await Promise.all([
        supabase.from('producto').select('id', { count: 'exact', head: true }).eq('estado', true),
        supabase.from('categoria').select('id', { count: 'exact', head: true }).eq('estado', true),
        supabase.from('producto').select('*').eq('estado', true),
      ])
      setN({ productos: p.count ?? 0, categorias: c.count ?? 0 })
      setBajos(((todos.data ?? []) as Producto[]).filter((x) => x.stock <= x.stock_minimo))
    })()
  }, [])
  const tarjetas = [
    { t: 'Productos activos', v: n.productos, icon: Package, c: 'from-choco-600 to-choco-400' },
    { t: 'Categorías activas', v: n.categorias, icon: Tags, c: 'from-miel-500 to-miel-300' },
    { t: 'Con stock bajo', v: bajos.length, icon: AlertTriangle, c: 'from-red-600 to-red-400' },
  ]
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-choco-800">Panel</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {tarjetas.map(({ t, v, icon: Icon, c }) => (
          <div key={t} className={`rounded-md bg-gradient-to-r ${c} p-5 text-white shadow`}>
            <div className="flex items-center justify-between"><span className="text-4xl font-bold">{v}</span><Icon size={36} className="opacity-70" /></div>
            <p className="mt-1 text-sm font-semibold">{t}</p>
          </div>
        ))}
      </div>
      <div className="card p-5">
        <h2 className="mb-3 font-bold text-choco-800">Productos con stock bajo</h2>
        {bajos.length === 0 ? <p className="text-sm text-slate-500">No hay alertas activas.</p> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {bajos.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.codigo} · {p.nombre}</span><span className="font-semibold text-red-600">{p.stock} / mín. {p.stock_minimo}</span></li>)}
          </ul>
        )}
      </div>
    </div>
  )
}
