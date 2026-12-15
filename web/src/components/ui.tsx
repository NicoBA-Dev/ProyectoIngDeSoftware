import type { ReactNode } from 'react'

export function Field({ label, error, hint, children }: { label: string; error?: { message?: string }; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-semibold text-red-600">{error.message}</span>}
    </label>
  )
}

export function Alert({ tipo = 'error', children }: { tipo?: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const c = { error: 'bg-red-50 text-red-700 border-red-200', ok: 'bg-emerald-50 text-emerald-700 border-emerald-200', info: 'bg-miel-100 text-choco-800 border-miel-300' }[tipo]
  return <div role="alert" className={`rounded border px-3 py-2 text-sm ${c}`}>{children}</div>
}

export function Spinner() {
  return <div className="flex justify-center p-10"><div className="h-8 w-8 animate-spin rounded-full border-4 border-choco-100 border-t-choco-600" /></div>
}

export function Logo({ className = 'h-10' }: { className?: string }) {
  return <img src="/logo-ceab.png" alt="CEAB" className={className} />
}

export function Modal({ titulo, onClose, children }: { titulo: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card my-8 w-full max-w-2xl" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 className="text-lg font-bold text-choco-800">{titulo}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="text-2xl leading-none text-slate-400 hover:text-slate-700">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
