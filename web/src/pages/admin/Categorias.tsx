import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Power } from 'lucide-react'
import type { z } from 'zod'
import { supabase } from '../../lib/supabase'
import type { Categoria } from '../../lib/types'
import { categoriaSchema } from '../../lib/validators'
import { nombreCosa, textoLibre } from '../../lib/inputs'
import { Alert, Card, Field, Modal, PageHeader, Spinner } from '../../components/ui'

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
    <Modal titulo={inicial ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose} alto={400}
      footer={<><button type="button" onClick={onClose} className="btn btn-ghost">Cancelar</button><button type="submit" form="form-categoria" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? 'Guardando…' : 'Guardar'}</button></>}>
      <form id="form-categoria" onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Nombre" error={errors.nombre}><input className="input" autoFocus maxLength={60} {...nombreCosa} {...register('nombre')} /></Field>
        <Field label="Descripción (opcional)" error={errors.descripcion}><textarea rows={3} maxLength={300} className="input" {...textoLibre} {...register('descripcion')} /></Field>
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
    <div>
      <PageHeader titulo="Categorías" crumbs={[{ label: 'Catálogo' }, { label: 'Categorías' }]} />
      {error && <Alert>{error}</Alert>}
      <Card titulo="Listado de categorías" bloque={false}
        acciones={<button className="btn btn-primary btn-sm" onClick={() => setEdit(null)}><Plus size={14} />Nueva categoría</button>}>
        {!filas ? <Spinner /> : (
          <div className="overflow-x-auto px-2 pb-5 sm:px-5">
            <table className="tabla">
              <thead><tr><th className="col-n">N°</th><th>Nombre</th><th className="hidden md:table-cell">Descripción</th><th>Estado</th><th className="text-right">Acciones</th></tr></thead>
              <tbody>
                {filas.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted">Aún no hay categorías. Crea la primera.</td></tr>}
                {filas.map((c, i) => (
                  <tr key={c.id}>
                    <td className="col-n">{i + 1}</td><td className="font-semibold">{c.nombre}</td><td className="hidden text-[#666] md:table-cell">{c.descripcion}</td>
                    <td><span className={`label ${c.estado ? 'label-ok' : 'label-gris'}`}>{c.estado ? 'Activa' : 'Inactiva'}</span></td>
                    <td><div className="flex justify-end gap-2">
                      <button className="btn btn-icon btn-icon-edit" onClick={() => setEdit(c)} aria-label={`Editar ${c.nombre}`} title="Editar"><Pencil size={15} /></button>
                      <button className={`btn btn-icon ${c.estado ? 'btn-icon-off' : 'btn-icon-ok'}`} onClick={() => alternar(c)} aria-label={c.estado ? 'Desactivar' : 'Activar'} title={c.estado ? 'Desactivar' : 'Activar'}><Power size={15} /></button></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit !== undefined && <Formulario inicial={edit} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void cargar() }} />}
    </div>
  )
}
