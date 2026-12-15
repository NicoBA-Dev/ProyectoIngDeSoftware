import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { useAuth } from '../auth/AuthContext'
import { loginSchema } from '../lib/validators'
import { Alert, Field, Logo } from '../components/ui'

type Datos = z.infer<typeof loginSchema>

export default function Login() {
  const { iniciarSesion, perfil, esPersonal, avisoInactividad } = useAuth()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({ resolver: zodResolver(loginSchema) })

  if (perfil) return <Navigate to={esPersonal ? '/admin' : '/'} replace />

  const enviar = async (d: Datos) => {
    const e = await iniciarSesion(d.correo, d.contrasena)
    if (e) setError(e); else nav('/')
  }
  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={handleSubmit(enviar)} noValidate className="card space-y-4 p-6">
        <div className="flex justify-center"><Logo className="h-16" /></div>
        <h1 className="text-center text-xl font-bold text-choco-800">Iniciar sesión</h1>
        {avisoInactividad && <Alert tipo="info">Tu sesión se cerró por 30 minutos de inactividad.</Alert>}
        {error && <Alert>{error}</Alert>}
        <Field label="Correo electrónico" error={errors.correo}><input type="email" autoComplete="email" className="input" {...register('correo')} /></Field>
        <Field label="Contraseña" error={errors.contrasena}><input type="password" autoComplete="current-password" className="input" {...register('contrasena')} /></Field>
        <button disabled={isSubmitting} className="btn-primary w-full">{isSubmitting ? 'Ingresando…' : 'Ingresar'}</button>
        <p className="text-center text-sm text-slate-600">¿Eres cliente nuevo? <Link to="/registro" className="font-semibold text-choco-600 underline">Crea tu cuenta</Link></p>
      </form>
    </div>
  )
}
