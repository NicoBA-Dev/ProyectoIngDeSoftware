import { Clock, Mail, MapPin, MessageCircle, Globe, Phone } from 'lucide-react'
import { CONTACTO } from '../lib/contacto'

export default function Contacto() {
  const filas = [
    { icon: Phone, t: 'Teléfono', v: CONTACTO.telefono, href: `tel:${CONTACTO.telefono.replace(/\s/g, '')}` },
    { icon: MessageCircle, t: 'WhatsApp', v: 'Escríbenos por WhatsApp', href: `https://wa.me/${CONTACTO.whatsapp}` },
    { icon: Mail, t: 'Correo', v: CONTACTO.correo, href: `mailto:${CONTACTO.correo}` },
    { icon: MapPin, t: 'Dirección', v: CONTACTO.direccion },
    { icon: Clock, t: 'Horario de atención', v: CONTACTO.horario },
    { icon: Globe, t: 'Facebook', v: 'Productos CEAB', href: CONTACTO.facebook },
  ]
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-choco-800">Contacto</h1>
      <div className="card divide-y divide-slate-100">
        {filas.map(({ icon: Icon, t, v, href }) => (
          <div key={t} className="flex items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-miel-100 text-choco-700"><Icon size={18} /></span>
            <div><p className="text-xs font-semibold uppercase text-slate-500">{t}</p>
              {href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="font-semibold text-choco-700 hover:underline">{v}</a> : <p className="font-semibold text-choco-800">{v}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
