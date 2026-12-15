import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { useCarritoProductos } from '../lib/useCarritoProductos'
import { telefonoBO } from '../lib/validators'
import { soloDigitos, soloLetras } from '../lib/inputs'
import { bs, PAGO_LABEL } from '../lib/types'
import { Alert, Card, Field, PageHeader, Spinner } from '../components/ui'

const schema = z.object({
  nombre: z.string().trim().min(2, 'Ingresa tu nombre completo').max(120),
  telefono: telefonoBO,
  direccion: z.string().trim().min(5, 'Ingresa una dirección de entrega válida').max(200),
  pago: z.enum(['efectivo', 'transferencia'], { error: 'Selecciona una modalidad de pago' }),
})
type Datos = z.infer<typeof schema>

export default function NuevoPedido() {
  const { perfil, cargando: authCargando } = useAuth()
  const { lineas, vaciar } = useCart()
  const { detalladas, total, cargando, hayNoDisponibles } = useCarritoProductos()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({
    resolver: zodResolver(schema),
    values: perfil ? { nombre: `${perfil.nombres} ${perfil.apellidos}`.trim(), telefono: perfil.telefono ?? '', direccion: perfil.direccion ?? '', pago: 'efectivo' } : undefined,
  })

  if (authCargando || cargando) return <Spinner />
  if (!perfil) return <Navigate to="/login" replace state={{ from: '/pedido/nuevo' }} />
  if (perfil.rol !== 'cliente') return <Alert tipo="info">Los pedidos solo pueden registrarse con una cuenta de cliente.</Alert>
  if (lineas.length === 0) return <Navigate to="/carrito" replace />

  const enviar = async (d: Datos) => {
    setError('')
    const { data, error: e } = await supabase.rpc('registrar_pedido', {
      p_nombre: d.nombre, p_telefono: d.telefono, p_direccion: d.direccion, p_pago: d.pago,
      p_items: lineas.map((l) => ({ producto_id: l.id, cantidad: l.cantidad })),
    })
    if (e) { setError(e.message); return }
    vaciar()
    nav(`/seguimiento/${(data as { codigo: string }).codigo}`, { replace: true, state: { nuevo: true } })
  }

  return (
    <div>
      <PageHeader titulo="Datos del pedido" sub="Paso 2 de 3 · Entrega y pago" crumbs={[{ label: 'Catálogo', to: '/' }, { label: 'Carrito', to: '/carrito' }, { label: 'Pedido' }]} />
      {hayNoDisponibles && <Alert>Hay productos no disponibles en tu carrito. <a className="font-semibold underline" href="/carrito">Revisa el carrito</a>.</Alert>}
      {error && <Alert>{error}</Alert>}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <Card titulo="Datos de contacto y entrega" sub="Entregas en el área urbana y metropolitana de Cochabamba">
          <form id="form-pedido" onSubmit={handleSubmit(enviar)} noValidate className="space-y-4">
            <Field label="Nombre completo" error={errors.nombre}><input className="input" maxLength={120} {...soloLetras} {...register('nombre')} /></Field>
            <Field label="Celular de contacto" error={errors.telefono} hint="8 dígitos, por ejemplo 63418018"><input type="tel" className="input" maxLength={8} {...soloDigitos} {...register('telefono')} /></Field>
            <Field label="Dirección de entrega (Cochabamba)" error={errors.direccion}><input className="input" maxLength={200} {...register('direccion')} /></Field>
            <fieldset>
              <legend className="mb-1.5 text-[14px] font-semibold text-ink">Modalidad de pago</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['efectivo', 'transferencia'] as const).map((m) => (
                  <label key={m} className="flex cursor-pointer items-center gap-2 rounded-[3px] border border-[#ccc] p-3 text-[14px] has-[:checked]:border-brand has-[:checked]:bg-[#fdf6ef]">
                    <input type="radio" value={m} {...register('pago')} />{PAGO_LABEL[m]}
                  </label>
                ))}
              </div>
              {errors.pago && <span role="alert" className="mt-1 block text-xs font-semibold text-peligro">{errors.pago.message}</span>}
              <p className="mt-2 text-xs text-muted">No se procesan cobros en línea: el pago se coordina al confirmar tu pedido.</p>
            </fieldset>
          </form>
        </Card>
        <Card titulo="Resumen">
          <ul className="divide-y divide-line text-[14px]">
            {detalladas.map(({ producto: p, cantidad, subtotal }) => (
              <li key={p.id} className="flex justify-between gap-3 py-2"><span>{cantidad} × {p.nombre}</span><span className="whitespace-nowrap">{bs(subtotal)}</span></li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between text-[18px] font-semibold text-ink"><span>Total</span><span className="text-brand">{bs(total)}</span></div>
          <button type="submit" form="form-pedido" disabled={isSubmitting || hayNoDisponibles} className="btn btn-primary btn-block mt-4">{isSubmitting ? 'Registrando…' : 'Confirmar pedido'}</button>
        </Card>
      </div>
    </div>
  )
}
