import { Link, NavLink, Outlet } from 'react-router-dom'
import { LogIn, LogOut, Phone, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/ui'
import { CONTACTO } from '../lib/contacto'

export default function PublicLayout() {
  const { perfil, esPersonal, cerrarSesion } = useAuth()
  const link = ({ isActive }: { isActive: boolean }) => `px-3 py-2 text-sm font-semibold ${isActive ? 'text-choco-700 border-b-2 border-miel-400' : 'text-slate-600 hover:text-choco-700'}`
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link to="/"><Logo className="h-12" /></Link>
          <nav className="flex items-center">
            <NavLink to="/" end className={link}>Catálogo</NavLink>
            <NavLink to="/contacto" className={link}>Contacto</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            {perfil ? (
              <>
                {esPersonal && <Link to="/admin" className="btn-accent"><LayoutDashboard size={16} />Panel</Link>}
                <span className="hidden text-sm text-slate-600 sm:inline">Hola, {perfil.nombres.split(' ')[0]}</span>
                <button onClick={cerrarSesion} className="btn-ghost"><LogOut size={16} />Salir</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost"><LogIn size={16} />Ingresar</Link>
                <Link to="/registro" className="btn-primary">Crear cuenta</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6"><Outlet /></main>
      <footer className="bg-choco-800 text-choco-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm">
          <span>© {new Date().getFullYear()} CEAB S.R.L. · Por una vida más saludable</span>
          <a href={`tel:${CONTACTO.telefono.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 text-miel-300"><Phone size={14} />{CONTACTO.telefono}</a>
        </div>
      </footer>
    </div>
  )
}
