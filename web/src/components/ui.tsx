import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export function Field({ label, error, hint, children }: { label: string; error?: { message?: string }; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-semibold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-semibold text-peligro">{error.message}</span>}
    </label>
  )
}

export function Alert({ tipo = 'error', children }: { tipo?: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const c = { error: 'bg-[#ffe9ec] text-[#c4344a] border-[#ffc9d1]', ok: 'bg-[#dcf8ee] text-[#087c54] border-[#b3efd8]', info: 'bg-[#fff3df] text-[#8a5410] border-[#fbdba5]' }[tipo]
  return <div role="alert" className={`mb-4 rounded-[3px] border px-4 py-3 text-[13px] ${c}`}>{children}</div>
}

export function Spinner() {
  return <div className="flex justify-center p-10"><div className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-brand" /></div>
}

export function Logo({ className = 'h-10', claro = false }: { className?: string; claro?: boolean }) {
  return <img src={claro ? '/logo-ceab-claro.png' : '/logo-ceab.png'} alt="CEAB" className={className} />
}

/** Encabezado de página estilo Adminty: título + subtítulo a la izquierda y migas de pan a la derecha. */
export function PageHeader({ titulo, sub, crumbs = [] }: { titulo: string; sub?: string; crumbs?: { label: string; to?: string }[] }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h1 className="text-[20px] font-semibold text-ink">{titulo}</h1>
        {sub && <p className="mt-1 text-[13px] text-muted">{sub}</p>}
      </div>
      <nav aria-label="Ruta" className="flex items-center gap-1 text-[13px] text-muted">
        <Home size={13} />
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-1">/{c.to ? <Link to={c.to} className="text-brand hover:underline">{c.label}</Link> : <span>{c.label}</span>}</span>
        ))}
      </nav>
    </div>
  )
}

export function Card({ titulo, sub, acciones, children, bloque = true }: { titulo?: string; sub?: string; acciones?: ReactNode; children: ReactNode; bloque?: boolean }) {
  return (
    <section className="card">
      {(titulo || acciones) && (
        <div className="card-header flex flex-wrap items-start justify-between gap-3">
          <div>{titulo && <h5>{titulo}</h5>}{sub && <p>{sub}</p>}</div>
          {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
        </div>
      )}
      {bloque ? <div className="card-block">{children}</div> : children}
    </section>
  )
}

/** Modal de tamaño fijo: cabecera y pie siempre visibles; solo el contenido se desplaza. */
export function Modal({ titulo, onClose, children, footer, alto = 640 }: { titulo: string; onClose: () => void; children: ReactNode; footer?: ReactNode; alto?: number }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex w-full max-w-2xl flex-col rounded-[5px] bg-white shadow-xl" style={{ height: `min(${alto}px, calc(100dvh - 24px))` }} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-[16px] font-semibold text-ink">{titulo}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="px-1 text-2xl leading-none text-muted hover:text-ink">×</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-line bg-white px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}
