import { Link, NavLink, Outlet } from 'react-router-dom'
import { ChevronDown, ClipboardList, LayoutDashboard, LogIn, LogOut, Phone, ShoppingCart } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/ui'
import { CONTACTO } from '../lib/contacto'
import { useCart } from '../cart/CartContext'

export default function PublicLayout() {
  const { perfil, esPersonal, cerrarSesion } = useAuth()
  const { cantidadTotal } = useCart()
  const [menu, setMenu] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [])
  const link = ({ isActive }: { isActive: boolean }) => `px-4 py-[11px] text-[14px] sm:py-[19px] ${isActive ? 'border-b-[3px] border-brand font-semibold text-brand' : 'border-b-[3px] border-transparent text-[#444] hover:text-brand'}`
  const iniciales = `${perfil?.nombres?.[0] ?? ''}${perfil?.apellidos?.[0] ?? ''}`.toUpperCase()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-white shadow-[0_1px_4px_rgba(0,0,0,.08)]">
        <div className="mx-auto flex min-h-[58px] max-w-[1200px] flex-wrap items-center justify-between px-4">
          <Link to="/" className="py-2"><Logo className="h-9" /></Link>
          <nav className="order-last flex w-full items-center justify-center border-t border-line sm:order-none sm:w-auto sm:border-t-0"><NavLink to="/" end className={link}>Catálogo</NavLink><NavLink to="/seguimiento" className={link}>Seguir pedido</NavLink><NavLink to="/contacto" className={link}>Contacto</NavLink></nav>
          <div className="flex items-center gap-2">
            <Link to="/carrito" className="relative p-2 text-[#444] hover:text-brand" aria-label={`Carrito, ${cantidadTotal} productos`}><ShoppingCart size={19} />{cantidadTotal > 0 && <span className="absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-peligro px-1 text-[10px] font-bold text-white">{cantidadTotal}</span>}</Link>
            {perfil ? (
              <div className="relative" ref={ref}>
                <button onClick={() => setMenu((v) => !v)} className="flex items-center gap-2 text-[14px] text-[#444]" aria-haspopup="menu" aria-expanded={menu}>
                  <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white">{iniciales}</span>
                  <span className="hidden sm:inline">{perfil.nombres}</span><ChevronDown size={13} />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 top-[44px] w-52 rounded-[3px] bg-white py-2 shadow-[0_4px_20px_rgba(0,0,0,.15)]">
                    {perfil.rol === 'cliente' && <Link role="menuitem" to="/mis-pedidos" onClick={() => setMenu(false)} className="flex items-center gap-2 px-4 py-2 text-[13px] hover:bg-lienzo"><ClipboardList size={14} />Mis pedidos</Link>}
                    {esPersonal && <Link role="menuitem" to="/admin" className="flex items-center gap-2 px-4 py-2 text-[13px] hover:bg-lienzo"><LayoutDashboard size={14} />Ir al panel</Link>}
                    <button role="menuitem" onClick={cerrarSesion} className="flex w-full items-center gap-2 px-4 py-2 text-left text-[13px] hover:bg-lienzo"><LogOut size={14} />Cerrar sesión</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm"><LogIn size={14} />Ingresar</Link>
                <Link to="/registro" className="btn btn-primary btn-sm">Crear cuenta</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-6 pt-6"><Outlet /></main>
      <footer className="bg-nav text-white/80">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-[13px]">
          <span>© {new Date().getFullYear()} CEAB S.R.L. · Por una vida más saludable</span>
          <a href={`tel:${CONTACTO.telefono.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 text-honey"><Phone size={13} />{CONTACTO.telefono}</a>
        </div>
      </footer>
    </div>
  )
}
