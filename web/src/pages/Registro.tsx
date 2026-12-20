import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate } from 'react-router-dom'
import type { z } from 'zod'
import { useAuth } from '../auth/AuthContext'
import { registroSchema } from '../lib/validators'
import { Alert, Field } from '../components/ui'
import { correo, soloDigitos, soloLetras, textoLibre } from '../lib/inputs'
import AuthLayout from '../layouts/AuthLayout'

type Datos = z.infer<typeof registroSchema>

export default function Registro() {
  const { registrar, perfil } = useAuth()
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({ resolver: zodResolver(registroSchema) })

  if (perfil) return <Navigate to="/" replace />

  const enviar = async (d: Datos) => {
    const e = await registrar(d)
    if (e) setError(e)
  }
  return (
    <AuthLayout titulo="Crear cuenta" ancho={560}>
      <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombres" error={errors.nombres}><input className="input" maxLength={80} autoComplete="given-name" {...soloLetras} {...register('nombres')} /></Field>
          <Field label="Apellidos" error={errors.apellidos}><input className="input" maxLength={80} autoComplete="family-name" {...soloLetras} {...register('apellidos')} /></Field>
        </div>
        <Field label="Correo electrónico" error={errors.correo}><input type="email" className="input" autoComplete="email" {...correo} {...register('correo')} /></Field>
        <Field label="Celular" error={errors.telefono} hint="8 dígitos, por ejemplo 63418018"><input type="tel" maxLength={8} className="input" autoComplete="tel-national" {...soloDigitos} {...register('telefono')} /></Field>
        <Field label="Dirección de entrega (Cochabamba)" error={errors.direccion}><input className="input" maxLength={200} autoComplete="street-address" {...textoLibre} {...register('direccion')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contraseña" error={errors.contrasena} hint="Mínimo 8 caracteres con un número"><input type="password" className="input" autoComplete="new-password" {...register('contrasena')} /></Field>
          <Field label="Confirmar contraseña" error={errors.confirmar}><input type="password" className="input" autoComplete="new-password" {...register('confirmar')} /></Field>
        </div>
        <button disabled={isSubmitting} className="btn btn-primary btn-block !mt-6">{isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        <p className="text-center text-[14px] text-[#666]">¿Ya tienes cuenta? <Link to="/login" className="font-semibold text-brand">Inicia sesión</Link></p>
      </form>
    </AuthLayout>
  )
}
