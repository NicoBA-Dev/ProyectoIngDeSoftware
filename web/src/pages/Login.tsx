import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useLocation } from 'react-router-dom'
import type { z } from 'zod'
import { useAuth } from '../auth/AuthContext'
import { loginSchema } from '../lib/validators'
import { correo } from '../lib/inputs'
import { Alert, Field } from '../components/ui'
import AuthLayout from '../layouts/AuthLayout'

type Datos = z.infer<typeof loginSchema>

export default function Login() {
  const { iniciarSesion, perfil, esPersonal, avisoInactividad } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({ resolver: zodResolver(loginSchema) })

  if (perfil) return <Navigate to={esPersonal ? '/admin' : (from ?? '/')} replace />

  const enviar = async (d: Datos) => {
    const e = await iniciarSesion(d.correo, d.contrasena)
    if (e) setError(e)
  }
  return (
    <AuthLayout titulo="Iniciar sesión">
      <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-4">
        {avisoInactividad && <Alert tipo="info">Tu sesión se cerró por 30 minutos de inactividad.</Alert>}
        {error && <Alert>{error}</Alert>}
        <Field label="Correo electrónico" error={errors.correo}><input type="email" autoComplete="email" placeholder="Tu correo electrónico" className="input" {...correo} {...register('correo')} /></Field>
        <Field label="Contraseña" error={errors.contrasena}><input type="password" autoComplete="current-password" placeholder="Tu contraseña" className="input" {...register('contrasena')} /></Field>
        <button disabled={isSubmitting} className="btn btn-primary btn-block !mt-6">{isSubmitting ? 'Ingresando…' : 'Ingresar'}</button>
        <p className="text-center text-[14px] text-[#666]">¿Eres cliente nuevo? <Link to="/registro" className="font-semibold text-brand">Crea tu cuenta</Link></p>
      </form>
    </AuthLayout>
  )
}
