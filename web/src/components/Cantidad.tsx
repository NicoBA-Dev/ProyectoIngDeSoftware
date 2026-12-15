import { Minus, Plus } from 'lucide-react'
import { enteroPositivo } from '../lib/inputs'

/** Selector de cantidad: nunca baja de 1 ni supera el stock disponible (RN-02). */
export default function Cantidad({ valor, max, onChange, etiqueta }: { valor: number; max: number; onChange: (n: number) => void; etiqueta: string }) {
  const fijar = (n: number) => onChange(Math.max(1, Math.min(max, Number.isFinite(n) ? n : 1)))
  return (
    <div className="stepper">
      <button type="button" onClick={() => fijar(valor - 1)} disabled={valor <= 1} aria-label={`Disminuir ${etiqueta}`}><Minus size={14} /></button>
      <input type="number" min={1} max={max} step={1} value={valor} aria-label={`Cantidad de ${etiqueta}`} {...enteroPositivo} onChange={(e) => fijar(parseInt(e.target.value, 10))} />
      <button type="button" onClick={() => fijar(valor + 1)} disabled={valor >= max} aria-label={`Aumentar ${etiqueta}`}><Plus size={14} /></button>
    </div>
  )
}
