import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Tags, Package, ClipboardList, Users, BarChart3, LogOut, Menu, Store } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/ui'

// Menú estilo Adminty: barra lateral oscura con grupos. 'solo' restringe por rol (RNF-03).
const items = [
  { to: '/admin', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/admin/categorias', label: 'Categorías', icon: Tags },
  { to: '/admin/productos', label: 'Productos', icon: Package },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList },
  { to: '/admin/usuarios', label: 'Usuarios', icon: Users, solo: 'admin' },
  { to: '/admin/reportes', label: 'Reportes', icon: BarChart3, solo: 'admin' },
]

export default function AdminLayout() {
  const { perfil, esAdmin, cerrarSesion } = useAuth()
  const [abierto, setAbierto] = useState(false)
  const rolTxt = esAdmin ? 'Administrador / Gerente' : 'Encargado de Ventas y Catálogo'
  return (
    <div className="min-h-screen bg-lienzo lg:flex">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-choco-800 text-choco-100 transition lg:static lg:translate-x-0 ${abierto ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-center bg-white py-3"><Logo className="h-12" /></div>
        <div className="border-b border-choco-700 px-5 py-4">
          <p className="font-semibold text-white">{perfil?.nombres} {perfil?.apellidos}</p>
          <p className="text-xs text-miel-300">{rolTxt}</p>
        </div>
        <nav className="space-y-1 p-3" onClick={() => setAbierto(false)}>
          {items.filter((i) => !i.solo || esAdmin).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-miel-400 text-choco-900' : 'hover:bg-choco-700'}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {abierto && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setAbierto(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between bg-gradient-to-r from-choco-700 to-choco-600 px-4 py-3 text-white">
          <button className="lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú"><Menu /></button>
          <span className="hidden font-semibold lg:block">Panel de gestión · CEAB S.R.L.</span>
          <div className="flex items-center gap-2">
            <Link to="/" className="btn-ghost !border-white/30 !bg-transparent !text-white hover:!bg-white/10"><Store size={16} />Ver tienda</Link>
            <button onClick={cerrarSesion} className="btn-accent"><LogOut size={16} />Salir</button>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6"><Outlet /></main>
      </div>
    </div>
  )
}
