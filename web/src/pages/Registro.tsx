import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { useAuth } from '../auth/AuthContext'
import { registroSchema } from '../lib/validators'
import { Alert, Field } from '../components/ui'

type Datos = z.infer<typeof registroSchema>

export default function Registro() {
  const { registrar, perfil } = useAuth()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({ resolver: zodResolver(registroSchema) })

  if (perfil) return <Navigate to="/" replace />

  const enviar = async (d: Datos) => {
    const e = await registrar(d)
    if (e) setError(e); else nav('/')
  }
  return (
    <div className="mx-auto max-w-lg">
      <form onSubmit={handleSubmit(enviar)} noValidate className="card space-y-4 p-6">
        <h1 className="text-xl font-bold text-choco-800">Crear cuenta de cliente</h1>
        {error && <Alert>{error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombres" error={errors.nombres}><input className="input" autoComplete="given-name" {...register('nombres')} /></Field>
          <Field label="Apellidos" error={errors.apellidos}><input className="input" autoComplete="family-name" {...register('apellidos')} /></Field>
        </div>
        <Field label="Correo electrónico" error={errors.correo}><input type="email" className="input" autoComplete="email" {...register('correo')} /></Field>
        <Field label="Celular" error={errors.telefono} hint="8 dígitos, por ejemplo 63418018"><input inputMode="numeric" maxLength={8} className="input" autoComplete="tel-national" {...register('telefono')} /></Field>
        <Field label="Dirección de entrega (Cochabamba)" error={errors.direccion}><input className="input" autoComplete="street-address" {...register('direccion')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contraseña" error={errors.contrasena} hint="Mínimo 8 caracteres con un número"><input type="password" className="input" autoComplete="new-password" {...register('contrasena')} /></Field>
          <Field label="Confirmar contraseña" error={errors.confirmar}><input type="password" className="input" autoComplete="new-password" {...register('confirmar')} /></Field>
        </div>
        <button disabled={isSubmitting} className="btn-primary w-full">{isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        <p className="text-center text-sm text-slate-600">¿Ya tienes cuenta? <Link to="/login" className="font-semibold text-choco-600 underline">Inicia sesión</Link></p>
      </form>
    </div>
  )
}
