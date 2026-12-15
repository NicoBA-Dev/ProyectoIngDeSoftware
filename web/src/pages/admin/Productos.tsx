import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Power } from 'lucide-react'
import type { z } from 'zod'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/AuthContext'
import { bs, type Categoria, type Producto } from '../../lib/types'
import { productoSchema } from '../../lib/validators'
import { Alert, Field, Modal, Spinner } from '../../components/ui'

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
    defaultValues: inicial ? { ...inicial } : { codigo: '', nombre: '', categoria_id: '', presentacion: '', precio_unitario: undefined, descripcion: '', ingredientes: '', vida_util: '', stock: 0, stock_minimo: 10, estado: true, destacado: false },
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
    const fila: Record<string, unknown> = { ...d, codigo: d.codigo.toUpperCase(), fotografia }
    if (precioBloqueado) delete fila.precio_unitario
    const { error: e } = inicial ? await supabase.from('producto').update(fila).eq('id', inicial.id) : await supabase.from('producto').insert(fila)
    if (e) setError(e.code === '23505' ? 'Ya existe un producto con ese código' : e.message.includes('precio') ? 'Solo el Administrador puede modificar el precio' : 'No se pudo guardar el producto')
    else onDone()
  }

  return (
    <Modal titulo={inicial ? `Editar ${inicial.nombre}` : 'Nuevo producto'} onClose={onClose}>
      <form onSubmit={handleSubmit(guardar)} noValidate className="space-y-4">
        {error && <Alert>{error}</Alert>}
        {precioBloqueado && !inicial && <Alert tipo="info">Los productos nuevos requieren precio: solo el Administrador puede registrarlos.</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Código único" error={errors.codigo}><input className="input uppercase" {...register('codigo')} disabled={!!inicial} /></Field>
          <Field label="Nombre" error={errors.nombre}><input className="input" {...register('nombre')} /></Field>
          <Field label="Categoría" error={errors.categoria_id}>
            <select className="input" {...register('categoria_id')}><option value="">Selecciona…</option>{categorias.filter((c) => c.estado || c.id === inicial?.categoria_id).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
          </Field>
          <Field label="Presentación / peso" error={errors.presentacion} hint="Ej.: Bolsa 500 g"><input className="input" {...register('presentacion')} /></Field>
          <Field label="Precio unitario (Bs)" error={errors.precio_unitario} hint={precioBloqueado ? 'Solo editable por el Administrador' : undefined}><input type="number" step="0.01" min="0" className="input" disabled={precioBloqueado} {...register('precio_unitario')} /></Field>
          <Field label="Vida útil" error={errors.vida_util} hint="Ej.: 30 días"><input className="input" {...register('vida_util')} /></Field>
          <Field label="Stock actual" error={errors.stock}><input type="number" min="0" step="1" className="input" {...register('stock')} /></Field>
          <Field label="Stock mínimo (alerta)" error={errors.stock_minimo}><input type="number" min="0" step="1" className="input" {...register('stock_minimo')} /></Field>
        </div>
        <Field label="Descripción breve" error={errors.descripcion}><textarea rows={2} className="input" {...register('descripcion')} /></Field>
        <Field label="Ingredientes" error={errors.ingredientes}><textarea rows={2} className="input" {...register('ingredientes')} /></Field>
        <Field label="Fotografía" hint="JPG, PNG o WEBP de hasta 2 MB" error={errArchivo ? { message: errArchivo } : undefined}>
          <input type="file" accept={TIPOS.join(',')} onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)} className="input" />
        </Field>
        {(archivo || inicial?.fotografia) && <img src={archivo ? URL.createObjectURL(archivo) : inicial?.fotografia ?? ''} alt="Vista previa" className="h-24 w-24 rounded object-cover" />}
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" {...register('estado')} />Activo (visible en el catálogo)</label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" {...register('destacado')} />Destacado</label>
        </div>
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="btn-ghost">Cancelar</button><button disabled={isSubmitting || (precioBloqueado && !inicial)} className="btn-primary">{isSubmitting ? 'Guardando…' : 'Guardar'}</button></div>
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-choco-800">Productos</h1>
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por código o nombre" aria-label="Buscar" className="input !w-64" />
          {esAdmin && <button className="btn-primary" onClick={() => setEdit(null)}><Plus size={16} />Nuevo</button>}
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {!filas ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-choco-50 text-xs uppercase text-choco-600"><tr><th className="p-3">Producto</th><th className="p-3">Categoría</th><th className="p-3">Precio</th><th className="p-3">Stock</th><th className="p-3">Estado</th><th className="p-3 text-right">Acciones</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {visibles.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-500">Sin productos para mostrar.</td></tr>}
              {visibles.map((p) => (
                <tr key={p.id}>
                  <td className="p-3"><div className="flex items-center gap-3">{p.fotografia ? <img src={p.fotografia} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-choco-50" />}<div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-slate-500">{p.codigo}</p></div></div></td>
                  <td className="p-3">{p.categoria?.nombre}</td><td className="p-3">{bs(p.precio_unitario)}</td>
                  <td className={`p-3 font-semibold ${p.stock <= p.stock_minimo ? 'text-red-600' : ''}`}>{p.stock}</td>
                  <td className="p-3"><span className={`rounded px-2 py-0.5 text-xs font-bold ${p.estado ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{p.estado ? 'Activo' : 'Inactivo'}</span></td>
                  <td className="space-x-2 p-3 text-right">
                    <button className="btn-ghost !px-2 !py-1" onClick={() => setEdit(p)} aria-label={`Editar ${p.nombre}`}><Pencil size={14} /></button>
                    <button className="btn-ghost !px-2 !py-1" onClick={() => alternar(p)} aria-label={p.estado ? 'Desactivar' : 'Activar'}><Power size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit !== undefined && <Formulario inicial={edit} categorias={categorias} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void cargar() }} />}
    </div>
  )
}
