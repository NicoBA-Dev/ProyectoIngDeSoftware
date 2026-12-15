import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/ui'

/** Pantalla de acceso estilo Adminty: fondo gris, logo arriba y tarjeta blanca centrada. */
export default function AuthLayout({ titulo, ancho = 450, children, pie }: { titulo: string; ancho?: number; children: ReactNode; pie?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f3f3f3] px-4 pb-10 pt-6">
      <div className="mx-auto" style={{ maxWidth: ancho }}>
        <div className="mb-4 flex justify-center"><Link to="/"><Logo className="h-14" /></Link></div>
        <div className="rounded-[5px] bg-white p-5 shadow-[0_1px_20px_0_rgba(69,90,100,.08)]">
          <h1 className="mb-5 text-center text-[28px] font-normal text-[#222]">{titulo}</h1>
          {children}
          <div className="mt-6 flex items-end justify-between border-t border-[#ccc] pt-4 text-[14px] text-nav">
            <div>{pie ?? <><p>Gracias por visitarnos.</p><Link to="/" className="font-semibold">Volver a la tienda</Link></>}</div>
            <Logo className="h-9" />
          </div>
        </div>
      </div>
    </div>
  )
}
