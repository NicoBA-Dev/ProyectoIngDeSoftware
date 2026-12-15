import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Power } from 'lucide-react'
import type { z } from 'zod'
import { supabase } from '../../lib/supabase'
import type { Categoria } from '../../lib/types'
import { categoriaSchema } from '../../lib/validators'
import { Alert, Field, Modal, Spinner } from '../../components/ui'

type Datos = z.infer<typeof categoriaSchema>

function Formulario({ inicial, onDone, onClose }: { inicial: Categoria | null; onDone: () => void; onClose: () => void }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Datos>({
    resolver: zodResolver(categoriaSchema), defaultValues: { nombre: inicial?.nombre ?? '', descripcion: inicial?.descripcion ?? '' },
  })
  const guardar = async (d: Datos) => {
    const fila = { nombre: d.nombre.trim(), descripcion: d.descripcion?.trim() || null }
    const { error } = inicial ? await supabase.from('categoria').update(fila).eq('id', inicial.id) : await supabase.from('categoria').insert(fila)
    if (error) setError(error.code === '23505' ? 'Ya existe una categoría con ese nombre' : 'No se pudo guardar la categoría'); else onDone()
  }
  return (
    <Modal titulo={inicial ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose}>
      <form onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Nombre" error={errors.nombre}><input className="input" autoFocus {...register('nombre')} /></Field>
        <Field label="Descripción (opcional)" error={errors.descripcion}><textarea rows={3} className="input" {...register('descripcion')} /></Field>
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="btn-ghost">Cancelar</button><button disabled={isSubmitting} className="btn-primary">Guardar</button></div>
      </form>
    </Modal>
  )
}

export default function Categorias() {
  const [filas, setFilas] = useState<Categoria[] | null>(null)
  const [edit, setEdit] = useState<Categoria | null | undefined>(undefined) // undefined = cerrado, null = nueva
  const [error, setError] = useState('')
  const cargar = useCallback(async () => {
    const { data } = await supabase.from('categoria').select('*').order('nombre')
    setFilas((data ?? []) as Categoria[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const alternar = async (c: Categoria) => {
    const { error } = await supabase.from('categoria').update({ estado: !c.estado }).eq('id', c.id)
    if (error) setError('No se pudo cambiar el estado'); else { setError(''); void cargar() }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-choco-800">Categorías</h1><button className="btn-primary" onClick={() => setEdit(null)}><Plus size={16} />Nueva</button></div>
      {error && <Alert>{error}</Alert>}
      {!filas ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-choco-50 text-xs uppercase text-choco-600"><tr><th className="p-3">Nombre</th><th className="p-3">Descripción</th><th className="p-3">Estado</th><th className="p-3 text-right">Acciones</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filas.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-slate-500">Aún no hay categorías. Crea la primera.</td></tr>}
              {filas.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-semibold">{c.nombre}</td><td className="p-3 text-slate-600">{c.descripcion}</td>
                  <td className="p-3"><span className={`rounded px-2 py-0.5 text-xs font-bold ${c.estado ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{c.estado ? 'Activa' : 'Inactiva'}</span></td>
                  <td className="space-x-2 p-3 text-right">
                    <button className="btn-ghost !px-2 !py-1" onClick={() => setEdit(c)} aria-label={`Editar ${c.nombre}`}><Pencil size={14} /></button>
                    <button className="btn-ghost !px-2 !py-1" onClick={() => alternar(c)} aria-label={c.estado ? 'Desactivar' : 'Activar'}><Power size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit !== undefined && <Formulario inicial={edit} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void cargar() }} />}
    </div>
  )
}
