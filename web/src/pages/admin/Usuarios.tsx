import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, Pencil, Plus, Power } from 'lucide-react'
import type { z } from 'zod'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/AuthContext'
import type { Perfil, Rol } from '../../lib/types'
import { claveNuevaSchema, usuarioEditarSchema, usuarioNuevoSchema } from '../../lib/validators'
import { soloDigitos, soloLetras } from '../../lib/inputs'
import { Alert, Card, Field, Modal, PageHeader, Spinner } from '../../components/ui'

const ROL_LABEL: Record<Rol, string> = { cliente: 'Cliente', encargado: 'Encargado de Ventas', administrador: 'Administrador' }
const ROL_CLASE: Record<Rol, string> = { cliente: 'label-info', encargado: 'label-brand', administrador: 'label-peligro' }

function FormNuevo({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.input<typeof usuarioNuevoSchema>, unknown, z.output<typeof usuarioNuevoSchema>>({
    resolver: zodResolver(usuarioNuevoSchema), defaultValues: { rol: 'encargado', telefono: '' },
  })
  const guardar = async (d: z.output<typeof usuarioNuevoSchema>) => {
    setError('')
    const { error: e } = await supabase.rpc('crear_usuario_interno', { p_correo: d.correo, p_contrasena: d.contrasena, p_nombres: d.nombres, p_apellidos: d.apellidos, p_telefono: d.telefono, p_rol: d.rol })
    if (e) setError(e.message); else onDone()
  }
  return (
    <Modal titulo="Nuevo usuario interno" onClose={onClose} alto={640}
      footer={<><button type="button" onClick={onClose} className="btn btn-ghost">Cancelar</button><button type="submit" form="form-usuario-nuevo" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? 'Creando…' : 'Crear usuario'}</button></>}>
      <form id="form-usuario-nuevo" onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombres" error={errors.nombres}><input className="input" maxLength={80} {...soloLetras} {...register('nombres')} /></Field>
          <Field label="Apellidos" error={errors.apellidos}><input className="input" maxLength={80} {...soloLetras} {...register('apellidos')} /></Field>
        </div>
        <Field label="Correo electrónico (usuario de acceso)" error={errors.correo}><input type="email" className="input" maxLength={120} autoComplete="off" {...register('correo')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Celular (opcional)" error={errors.telefono}><input type="tel" className="input" maxLength={8} {...soloDigitos} {...register('telefono')} /></Field>
          <Field label="Rol" error={errors.rol}>
            <select className="input" {...register('rol')}><option value="encargado">Encargado de Ventas y Catálogo</option><option value="administrador">Administrador / Gerente</option></select>
          </Field>
        </div>
        <Field label="Contraseña inicial" error={errors.contrasena} hint="Mínimo 8 caracteres con un número. Compártela de forma segura."><input type="password" className="input" maxLength={72} autoComplete="new-password" {...register('contrasena')} /></Field>
      </form>
    </Modal>
  )
}

function FormEditar({ usuario, esYo, onDone, onClose }: { usuario: Perfil; esYo: boolean; onDone: () => void; onClose: () => void }) {
  const [error, setError] = useState('')
  const esCliente = usuario.rol === 'cliente'
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.input<typeof usuarioEditarSchema>, unknown, z.output<typeof usuarioEditarSchema>>({
    resolver: zodResolver(usuarioEditarSchema),
    defaultValues: { nombres: usuario.nombres, apellidos: usuario.apellidos, telefono: usuario.telefono ?? '', rol: usuario.rol, estado: usuario.estado },
  })
  const guardar = async (d: z.output<typeof usuarioEditarSchema>) => {
    setError('')
    const cambios: Record<string, unknown> = { nombres: d.nombres, apellidos: d.apellidos, telefono: d.telefono || null }
    if (!esYo) { cambios.estado = d.estado; if (!esCliente) cambios.rol = d.rol }
    const { error: e } = await supabase.from('usuario').update(cambios).eq('id', usuario.id)
    if (e) setError(e.message); else onDone()
  }
  return (
    <Modal titulo={`Editar ${usuario.nombres}`} onClose={onClose} alto={560}
      footer={<><button type="button" onClick={onClose} className="btn btn-ghost">Cancelar</button><button type="submit" form="form-usuario-editar" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? 'Guardando…' : 'Guardar'}</button></>}>
      <form id="form-usuario-editar" onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        {esYo && <Alert tipo="info">Es tu propia cuenta: no puedes cambiar tu rol ni desactivarla.</Alert>}
        <Field label="Correo"><input className="input" value={usuario.correo} disabled readOnly /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombres" error={errors.nombres}><input className="input" maxLength={80} {...soloLetras} {...register('nombres')} /></Field>
          <Field label="Apellidos" error={errors.apellidos}><input className="input" maxLength={80} {...soloLetras} {...register('apellidos')} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Celular" error={errors.telefono}><input type="tel" className="input" maxLength={8} {...soloDigitos} {...register('telefono')} /></Field>
          <Field label="Rol" error={errors.rol}>
            <select className="input" disabled={esYo || esCliente} {...register('rol')}>
              {esCliente && <option value="cliente">Cliente</option>}
              <option value="encargado">Encargado de Ventas y Catálogo</option><option value="administrador">Administrador / Gerente</option>
            </select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-[14px] font-semibold text-ink"><input type="checkbox" disabled={esYo} {...register('estado')} />Cuenta activa</label>
      </form>
    </Modal>
  )
}

function FormClave({ usuario, onDone, onClose }: { usuario: Perfil; onDone: () => void; onClose: () => void }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof claveNuevaSchema>>({ resolver: zodResolver(claveNuevaSchema) })
  const guardar = async (d: z.infer<typeof claveNuevaSchema>) => {
    setError('')
    const { error: e } = await supabase.rpc('restablecer_contrasena', { p_id: usuario.id, p_contrasena: d.contrasena })
    if (e) setError(e.message); else onDone()
  }
  return (
    <Modal titulo="Restablecer contraseña" onClose={onClose} alto={360}
      footer={<><button type="button" onClick={onClose} className="btn btn-ghost">Cancelar</button><button type="submit" form="form-clave" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? 'Guardando…' : 'Restablecer'}</button></>}>
      <form id="form-clave" onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <p className="text-[14px] text-[#555]">Nueva contraseña para <strong>{usuario.nombres} {usuario.apellidos}</strong> ({usuario.correo}).</p>
        <Field label="Nueva contraseña" error={errors.contrasena} hint="Mínimo 8 caracteres con un número"><input type="password" className="input" maxLength={72} autoComplete="new-password" autoFocus {...register('contrasena')} /></Field>
      </form>
    </Modal>
  )
}

type Vista = { tipo: 'nuevo' } | { tipo: 'editar' | 'clave'; u: Perfil } | null

export default function Usuarios() {
  const { perfil } = useAuth()
  const [filas, setFilas] = useState<Perfil[] | null>(null)
  const [rol, setRol] = useState<Rol | ''>('')
  const [q, setQ] = useState('')
  const [vista, setVista] = useState<Vista>(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('usuario').select('*').order('rol').order('apellidos')
    setFilas((data ?? []) as Perfil[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const alternar = async (u: Perfil) => {
    const { error: e } = await supabase.from('usuario').update({ estado: !u.estado }).eq('id', u.id)
    if (e) setError(e.message); else { setError(''); void cargar() }
  }
  const terminado = (texto: string) => { setVista(null); setMsg(texto); setError(''); void cargar() }
  const visibles = (filas ?? []).filter((u) => (!rol || u.rol === rol) && `${u.nombres} ${u.apellidos} ${u.correo}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div>
      <PageHeader titulo="Usuarios" sub="Cuentas del personal interno y clientes registrados" crumbs={[{ label: 'Administración' }, { label: 'Usuarios' }]} />
      {error && <Alert>{error}</Alert>}
      {msg && <Alert tipo="ok">{msg}</Alert>}
      <Card titulo="Listado de usuarios" sub="Las cuentas se desactivan, nunca se eliminan: se conserva el historial de operaciones" bloque={false}
        acciones={<>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nombre o correo" aria-label="Buscar" className="input !h-[32px] !w-full !text-[13px] sm:!w-52" />
          <select value={rol} onChange={(e) => setRol(e.target.value as Rol | '')} aria-label="Filtrar por rol" className="input !h-[32px] !w-full !py-0 !text-[13px] sm:!w-44">
            <option value="">Todos los roles</option><option value="administrador">Administradores</option><option value="encargado">Encargados</option><option value="cliente">Clientes</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => { setMsg(''); setVista({ tipo: 'nuevo' }) }}><Plus size={14} />Nuevo usuario</button>
        </>}>
        {!filas ? <Spinner /> : (
          <div className="overflow-x-auto px-2 pb-5 sm:px-5">
            <table className="tabla">
              <thead><tr><th>Usuario</th><th className="hidden sm:table-cell">Rol</th><th>Estado</th><th className="text-right">Acciones</th></tr></thead>
              <tbody>
                {visibles.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-muted">No hay usuarios para mostrar.</td></tr>}
                {visibles.map((u) => (
                  <tr key={u.id}>
                    <td><p className="font-semibold">{u.nombres} {u.apellidos}{u.id === perfil?.id && <span className="ml-2 text-xs font-normal text-muted">(tú)</span>}</p><p className="text-xs text-muted">{u.correo}</p></td>
                    <td className="hidden sm:table-cell"><span className={`label ${ROL_CLASE[u.rol]}`}>{ROL_LABEL[u.rol]}</span></td>
                    <td><span className={`label ${u.estado ? 'label-ok' : 'label-gris'}`}>{u.estado ? 'Activo' : 'Inactivo'}</span></td>
                    <td><div className="flex justify-end gap-2">
                      <button className="btn btn-icon btn-icon-edit" onClick={() => { setMsg(''); setVista({ tipo: 'editar', u }) }} aria-label={`Editar ${u.nombres}`} title="Editar"><Pencil size={15} /></button>
                      {u.rol !== 'cliente' && <button className="btn btn-icon btn-icon-edit" onClick={() => { setMsg(''); setVista({ tipo: 'clave', u }) }} aria-label={`Restablecer contraseña de ${u.nombres}`} title="Restablecer contraseña"><KeyRound size={15} /></button>}
                      <button className={`btn btn-icon ${u.estado ? 'btn-icon-off' : 'btn-icon-ok'}`} disabled={u.id === perfil?.id} onClick={() => alternar(u)} aria-label={u.estado ? 'Desactivar' : 'Activar'} title={u.estado ? 'Desactivar' : 'Activar'}><Power size={15} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {vista?.tipo === 'nuevo' && <FormNuevo onClose={() => setVista(null)} onDone={() => terminado('Usuario creado. Ya puede iniciar sesión con su correo y contraseña.')} />}
      {vista?.tipo === 'editar' && <FormEditar usuario={vista.u} esYo={vista.u.id === perfil?.id} onClose={() => setVista(null)} onDone={() => terminado('Cambios guardados.')} />}
      {vista?.tipo === 'clave' && <FormClave usuario={vista.u} onClose={() => setVista(null)} onDone={() => terminado('Contraseña restablecida.')} />}
    </div>
  )
}
