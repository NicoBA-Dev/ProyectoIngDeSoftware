import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Power } from 'lucide-react'
import type { z } from 'zod'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/AuthContext'
import { bs, type Categoria, type Producto } from '../../lib/types'
import { productoSchema } from '../../lib/validators'
import { buscador, decimalPositivo, enteroPositivo, nombreCosa, textoLibre } from '../../lib/inputs'
import { Alert, Card, Field, Modal, PageHeader, Spinner } from '../../components/ui'

type Entrada = z.input<typeof productoSchema>
type Datos = z.output<typeof productoSchema>

const TIPOS = ['image/jpeg', 'image/png', 'image/webp']

function Formulario({ inicial, categorias, onDone, onClose }: { inicial: Producto | null; categorias: Categoria[]; onDone: () => void; onClose: () => void }) {
  const { esAdmin } = useAuth()
  const [error, setError] = useState('')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [errArchivo, setErrArchivo] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Entrada, unknown, Datos>({
    resolver: zodResolver(productoSchema),
    defaultValues: inicial ? { ...inicial } : { nombre: '', categoria_id: '', presentacion: '', precio_unitario: undefined, descripcion: '', ingredientes: '', vida_util: '', stock: 0, stock_minimo: 10, estado: true, destacado: false },
  })
  // RN-04 / CA-04: el Encargado no puede fijar ni editar el precio. Para productos nuevos lo fija el Administrador.
  const precioBloqueado = !esAdmin

  const elegirArchivo = (f: File | null) => {
    setErrArchivo('')
    if (f && !TIPOS.includes(f.type)) { setErrArchivo('Formato no permitido. Usa JPG, PNG o WEBP'); return }
    if (f && f.size > 2 * 1024 * 1024) { setErrArchivo('La imagen no debe superar 2 MB'); return }
    setArchivo(f)
  }

  const guardar = async (d: Datos) => {
    setError('')
    let fotografia = inicial?.fotografia ?? null
    if (archivo) {
      const ext = archivo.type === 'image/png' ? 'png' : archivo.type === 'image/webp' ? 'webp' : 'jpg'
      const ruta = `${crypto.randomUUID()}.${ext}`
      const { error: e } = await supabase.storage.from('productos').upload(ruta, archivo, { contentType: archivo.type })
      if (e) { setError('No se pudo subir la fotografía'); return }
      fotografia = supabase.storage.from('productos').getPublicUrl(ruta).data.publicUrl
    }
    const fila: Record<string, unknown> = { ...d, fotografia }
    if (precioBloqueado) delete fila.precio_unitario
    const { error: e } = inicial ? await supabase.from('producto').update(fila).eq('id', inicial.id) : await supabase.from('producto').insert(fila)
    if (e) setError(e.code === '23505' ? 'Ya existe un producto con esos datos' : e.message.includes('precio') ? 'Solo el Administrador puede modificar el precio' : 'No se pudo guardar el producto')
    else onDone()
  }

  return (
    <Modal titulo={inicial ? `Editar ${inicial.nombre}` : 'Nuevo producto'} onClose={onClose} alto={720}
      footer={<><button type="button" onClick={onClose} className="btn btn-ghost">Cancelar</button><button type="submit" form="form-producto" disabled={isSubmitting || (precioBloqueado && !inicial)} className="btn btn-primary">{isSubmitting ? 'Guardando…' : 'Guardar'}</button></>}>
      <form id="form-producto" onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        {precioBloqueado && !inicial && <Alert tipo="info">Los productos nuevos requieren precio: solo el Administrador puede registrarlos.</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 rounded-[3px] bg-[#fdf6ef] px-3 py-2 text-[13px] text-ink"><span className="font-semibold">Código de producción: </span>{inicial ? <><span className="font-semibold text-brand">{inicial.codigo}</span><span className="mt-0.5 block break-all text-xs text-muted">ID único: {inicial.id}</span></> : <span className="text-muted">se asigna automáticamente al guardar</span>}</div>
          <Field label="Nombre" error={errors.nombre}><input className="input" maxLength={120} {...nombreCosa} {...register('nombre')} /></Field>
          <Field label="Categoría" error={errors.categoria_id}>
            <select className="input" {...register('categoria_id')}><option value="">Selecciona…</option>{categorias.filter((c) => c.estado || c.id === inicial?.categoria_id).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
          </Field>
          <Field label="Presentación / peso" error={errors.presentacion} hint="Ej.: Bolsa 500 g"><input className="input" maxLength={60} {...nombreCosa} {...register('presentacion')} /></Field>
          <Field label="Precio unitario (Bs)" error={errors.precio_unitario} hint={precioBloqueado ? 'Solo editable por el Administrador' : undefined}><input type="number" step="0.01" min="0.1" max="99999" className="input" disabled={precioBloqueado} {...decimalPositivo} {...register('precio_unitario')} /></Field>
          <Field label="Vida útil" error={errors.vida_util} hint="Ej.: 30 días"><input className="input" maxLength={60} {...nombreCosa} {...register('vida_util')} /></Field>
          <Field label="Stock actual" error={errors.stock}><input type="number" min="0" max="100000" step="1" className="input" {...enteroPositivo} {...register('stock')} /></Field>
          <Field label="Stock mínimo (alerta)" error={errors.stock_minimo}><input type="number" min="0" max="100000" step="1" className="input" {...enteroPositivo} {...register('stock_minimo')} /></Field>
        </div>
        <Field label="Descripción breve" error={errors.descripcion}><textarea rows={2} maxLength={400} className="input" {...textoLibre} {...register('descripcion')} /></Field>
        <Field label="Ingredientes" error={errors.ingredientes}><textarea rows={2} maxLength={600} className="input" {...textoLibre} {...register('ingredientes')} /></Field>
        <Field label="Fotografía" hint="JPG, PNG o WEBP de hasta 2 MB" error={errArchivo ? { message: errArchivo } : undefined}>
          <input type="file" accept={TIPOS.join(',')} onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)} className="input" />
        </Field>
        {(archivo || inicial?.fotografia) && <img src={archivo ? URL.createObjectURL(archivo) : inicial?.fotografia ?? ''} alt="Vista previa" className="h-24 w-24 rounded object-cover" />}
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-[14px] font-semibold text-ink"><input type="checkbox" {...register('estado')} />Activo (visible en el catálogo)</label>
          <label className="flex items-center gap-2 text-[14px] font-semibold text-ink"><input type="checkbox" {...register('destacado')} />Destacado</label>
        </div>
      </form>
    </Modal>
  )
}

export default function Productos() {
  const [filas, setFilas] = useState<Producto[] | null>(null)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [edit, setEdit] = useState<Producto | null | undefined>(undefined)
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const { esAdmin } = useAuth()

  const cargar = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from('producto').select('*, categoria(nombre, estado)').order('nombre'),
      supabase.from('categoria').select('*').order('nombre'),
    ])
    setFilas((p.data ?? []) as Producto[]); setCategorias((c.data ?? []) as Categoria[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const alternar = async (p: Producto) => {
    const { error } = await supabase.from('producto').update({ estado: !p.estado }).eq('id', p.id)
    if (error) setError('No se pudo cambiar el estado'); else { setError(''); void cargar() }
  }
  const visibles = (filas ?? []).filter((p) => `${p.codigo} ${p.nombre}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div>
      <PageHeader titulo="Productos" crumbs={[{ label: 'Catálogo' }, { label: 'Productos' }]} />
      {error && <Alert>{error}</Alert>}
      <Card titulo="Listado de productos" sub={esAdmin ? undefined : 'El precio solo puede modificarlo el Administrador'} bloque={false}
        acciones={<>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por código o nombre" aria-label="Buscar" maxLength={60} {...buscador} className="input !h-[32px] !w-full !text-[13px] sm:!w-60" />
          {esAdmin && <button className="btn btn-primary btn-sm" onClick={() => setEdit(null)}><Plus size={14} />Nuevo producto</button>}
        </>}>
        {!filas ? <Spinner /> : (
          <div className="overflow-x-auto px-2 pb-5 sm:px-5">
            <table className="tabla">
              <thead><tr><th className="col-n">N°</th><th>Producto</th><th className="hidden md:table-cell">Categoría</th><th>Precio</th><th>Stock</th><th className="hidden md:table-cell">Estado</th><th className="text-right">Acciones</th></tr></thead>
              <tbody>
                {visibles.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-muted">Sin productos para mostrar.</td></tr>}
                {visibles.map((p, i) => (
                  <tr key={p.id}>
                    <td className="col-n">{i + 1}</td><td><div className="flex items-center gap-3">{p.fotografia ? <img src={p.fotografia} alt="" className="hidden h-10 w-10 shrink-0 rounded object-cover sm:block" /> : <div className="hidden h-10 w-10 shrink-0 rounded bg-[#f1ece8] sm:block" />}<div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-muted">{p.codigo}</p>{!p.estado && <span className="label label-gris mt-1 md:hidden">Inactivo</span>}</div></div></td>
                    <td className="hidden md:table-cell">{p.categoria?.nombre}</td><td className="whitespace-nowrap">{bs(p.precio_unitario)}</td>
                    <td className={p.stock <= p.stock_minimo ? 'font-semibold text-peligro' : ''}>{p.stock}</td>
                    <td className="hidden md:table-cell"><span className={`label ${p.estado ? 'label-ok' : 'label-gris'}`}>{p.estado ? 'Activo' : 'Inactivo'}</span></td>
                    <td><div className="flex justify-end gap-2">
                      <button className="btn btn-icon btn-icon-edit" onClick={() => setEdit(p)} aria-label={`Editar ${p.nombre}`} title="Editar"><Pencil size={15} /></button>
                      <button className={`btn btn-icon ${p.estado ? 'btn-icon-off' : 'btn-icon-ok'}`} onClick={() => alternar(p)} aria-label={p.estado ? 'Desactivar' : 'Activar'} title={p.estado ? 'Desactivar' : 'Activar'}><Power size={15} /></button></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit !== undefined && <Formulario inicial={edit} categorias={categorias} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void cargar() }} />}
    </div>
  )
}
