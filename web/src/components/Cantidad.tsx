import { Minus, Plus } from 'lucide-react'
import { enteroPositivo } from '../lib/inputs'

/** Selector de cantidad: nunca baja de 1 ni supera el stock disponible (RN-02). */
export default function Cantidad({ valor, max, onChange, etiqueta }: { valor: number; max: number; onChange: (n: number) => void; etiqueta: string }) {
  const fijar = (n: number) => onChange(Math.max(1, Math.min(max, Number.isFinite(n) ? n : 1)))
  return (
    <div className="inline-flex items-center">
      <button type="button" className="btn btn-ghost btn-sm !rounded-r-none" onClick={() => fijar(valor - 1)} disabled={valor <= 1} aria-label={`Disminuir ${etiqueta}`}><Minus size={13} /></button>
      <input type="number" min={1} max={max} step={1} value={valor} aria-label={`Cantidad de ${etiqueta}`} {...enteroPositivo}
        onChange={(e) => fijar(parseInt(e.target.value, 10))}
        className="input !h-[31px] !w-14 !rounded-none !px-1 text-center" />
      <button type="button" className="btn btn-ghost btn-sm !rounded-l-none" onClick={() => fijar(valor + 1)} disabled={valor >= max} aria-label={`Aumentar ${etiqueta}`}><Plus size={13} /></button>
    </div>
  )
}
