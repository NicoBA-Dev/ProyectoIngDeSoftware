import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { CartProvider } from './cart/CartContext'
import { supabaseConfigurado } from './lib/supabase'
import { Alert, Spinner } from './components/ui'
import PublicLayout from './layouts/PublicLayout'
import AdminLayout from './layouts/AdminLayout'
import Catalogo from './pages/Catalogo'
import ProductoDetalle from './pages/ProductoDetalle'
import Contacto from './pages/Contacto'
import Login from './pages/Login'
import Registro from './pages/Registro'
import Dashboard from './pages/admin/Dashboard'
import Categorias from './pages/admin/Categorias'
import Productos from './pages/admin/Productos'
import Proximamente from './pages/admin/Proximamente'
import Pedidos from './pages/admin/Pedidos'
import Carrito from './pages/Carrito'
import NuevoPedido from './pages/NuevoPedido'
import Seguimiento from './pages/Seguimiento'
import MisPedidos from './pages/MisPedidos'

function SoloPersonal({ soloAdmin = false }: { soloAdmin?: boolean }) {
  const { cargando, perfil, esPersonal, esAdmin } = useAuth()
  if (cargando) return <Spinner />
  if (!perfil) return <Navigate to="/login" replace />
  if (!esPersonal || (soloAdmin && !esAdmin)) return <Navigate to="/" replace />
  return <Outlet />
}

export default function App() {
  if (!supabaseConfigurado) {
    return <div className="mx-auto max-w-xl p-8"><Alert>Falta configurar Supabase: copia <code>.env.example</code> a <code>.env</code> y completa <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</Alert></div>
  }
  return (
    <AuthProvider>
      <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Catalogo />} />
            <Route path="producto/:id" element={<ProductoDetalle />} />
            <Route path="contacto" element={<Contacto />} />
            <Route path="carrito" element={<Carrito />} />
            <Route path="pedido/nuevo" element={<NuevoPedido />} />
            <Route path="seguimiento/:codigo?" element={<Seguimiento />} />
            <Route path="mis-pedidos" element={<MisPedidos />} />
          </Route>
          <Route path="login" element={<Login />} />
          <Route path="registro" element={<Registro />} />
          <Route element={<SoloPersonal />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="categorias" element={<Categorias />} />
              <Route path="productos" element={<Productos />} />
              <Route path="pedidos" element={<Pedidos />} />
              <Route element={<SoloPersonal soloAdmin />}>
                <Route path="usuarios" element={<Proximamente titulo="Usuarios" />} />
                <Route path="reportes" element={<Proximamente titulo="Reportes" />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  )
}
