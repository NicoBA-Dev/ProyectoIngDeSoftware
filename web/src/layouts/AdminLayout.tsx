import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Bell, ChevronDown, ClipboardList, LayoutDashboard, LogOut, Maximize, Menu, Package, Store, Tags, Users, BarChart3, UserRound } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../lib/supabase'
import { Logo } from '../components/ui'

// Menú agrupado con "captions" como en Adminty. 'solo' restringe por rol (RNF-03).
type Item = { to: string; label: string; icon: typeof Tags; end?: boolean }
const grupos: { caption: string; solo?: string; items: Item[] }[] = [
  { caption: 'Navegación', items: [{ to: '/admin', label: 'Panel', icon: LayoutDashboard, end: true }] },
  { caption: 'Catálogo', items: [
    { to: '/admin/categorias', label: 'Categorías', icon: Tags },
    { to: '/admin/productos', label: 'Productos', icon: Package },
  ] },
  { caption: 'Ventas', items: [{ to: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList }] },
  { caption: 'Administración', solo: 'admin', items: [
    { to: '/admin/usuarios', label: 'Usuarios', icon: Users },
    { to: '/admin/reportes', label: 'Reportes', icon: BarChart3 },
  ] },
]

export default function AdminLayout() {
  const { perfil, esAdmin, cerrarSesion } = useAuth()
  const [abierto, setAbierto] = useState(false)
  const [menuUsuario, setMenuUsuario] = useState(false)
  const [bajos, setBajos] = useState(0)
  const refMenu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.from('producto').select('stock, stock_minimo').eq('estado', true)
      setBajos((data ?? []).filter((p) => p.stock <= p.stock_minimo).length)
    })()
  }, [])
  useEffect(() => {
    const fuera = (e: MouseEvent) => { if (refMenu.current && !refMenu.current.contains(e.target as Node)) setMenuUsuario(false) }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [])

  const pantallaCompleta = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen() }
  const rol = esAdmin ? 'Administrador / Gerente' : 'Encargado de Ventas'
  const iniciales = `${perfil?.nombres?.[0] ?? ''}${perfil?.apellidos?.[0] ?? ''}`.toUpperCase()

  return (
    <div className="min-h-screen bg-lienzo">
      {/* Barra lateral */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[240px] overflow-y-auto bg-nav transition-transform lg:translate-x-0 ${abierto ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[58px] items-center px-5"><Logo claro className="h-9" /></div>
        <nav onClick={() => setAbierto(false)}>
          {grupos.filter((g) => !g.solo || esAdmin).map((g) => (
            <div key={g.caption}>
              <p className="nav-caption">{g.caption}</p>
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'activo' : ''}`}>
                  <Icon size={16} />{label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {abierto && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setAbierto(false)} />}

      {/* Cabecera */}
      <header className="fixed left-0 right-0 top-0 z-20 flex h-[58px] items-center justify-between bg-white pl-3 pr-5 shadow-[0_1px_4px_rgba(0,0,0,.08)] lg:left-[240px]">
        <div className="flex items-center gap-1 text-[#444]">
          <button className="p-2 lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú"><Menu size={20} /></button>
          <button className="hidden p-2 hover:text-brand lg:block" onClick={pantallaCompleta} aria-label="Pantalla completa"><Maximize size={17} /></button>
          <Link to="/" className="hidden items-center gap-2 p-2 text-[13px] hover:text-brand sm:flex"><Store size={16} />Ver tienda</Link>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/admin/productos" className="relative p-2 text-[#444] hover:text-brand" aria-label={`${bajos} productos con stock bajo`} title="Productos con stock bajo">
            <Bell size={18} />
            {bajos > 0 && <span className="absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-peligro px-1 text-[10px] font-bold text-white">{bajos}</span>}
          </Link>
          <div className="relative" ref={refMenu}>
            <button onClick={() => setMenuUsuario((v) => !v)} className="flex items-center gap-2 text-[14px] text-[#444]" aria-haspopup="menu" aria-expanded={menuUsuario}>
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white">{iniciales || <UserRound size={14} />}</span>
              <span className="hidden sm:inline">{perfil?.nombres}</span>
              <ChevronDown size={13} />
            </button>
            {menuUsuario && (
              <div role="menu" className="absolute right-0 top-[44px] w-56 rounded-[3px] bg-white py-2 shadow-[0_4px_20px_rgba(0,0,0,.15)]">
                <div className="border-b border-line px-4 pb-2"><p className="text-[13px] font-semibold text-ink">{perfil?.nombres} {perfil?.apellidos}</p><p className="text-xs text-muted">{rol}</p></div>
                <button role="menuitem" onClick={cerrarSesion} className="flex w-full items-center gap-2 px-4 py-2 text-left text-[13px] hover:bg-lienzo"><LogOut size={14} />Cerrar sesión</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="min-h-screen px-4 pb-8 pt-[78px] lg:ml-[240px] lg:px-[39px]"><Outlet /></main>
    </div>
  )
}
