import { Clock, Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { CONTACTO } from '../lib/contacto'
import { PageHeader } from '../components/ui'

export default function Contacto() {
  const filas = [
    { icon: Phone, t: 'Teléfono', v: CONTACTO.telefono, href: `tel:${CONTACTO.telefono.replace(/\s/g, '')}` },
    { icon: MessageCircle, t: 'WhatsApp', v: 'Escríbenos por WhatsApp', href: `https://wa.me/${CONTACTO.whatsapp}` },
    { icon: Mail, t: 'Correo', v: CONTACTO.correo, href: `mailto:${CONTACTO.correo}` },
    { icon: MapPin, t: 'Dirección', v: CONTACTO.direccion },
    { icon: Clock, t: 'Horario de atención', v: CONTACTO.horario },
    { icon: Globe, t: 'Facebook', v: 'Productos CEAB', href: CONTACTO.facebook },
  ]
  const colores = ['bg-c-aviso', 'bg-c-ok', 'bg-c-peligro', 'bg-c-info', 'bg-c-aviso', 'bg-c-ok']
  return (
    <div>
      <PageHeader titulo="Contacto" sub="Estamos para atender tus consultas" crumbs={[{ label: 'Contacto' }]} />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filas.map(({ icon: Icon, t, v, href }, i) => (
          <div key={t} className="card !mb-0 flex items-center gap-4 p-5">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white ${colores[i]}`}><Icon size={20} /></span>
            <div className="min-w-0"><p className="text-[12px] uppercase tracking-wide text-muted">{t}</p>
              {href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="break-words text-[14px] font-semibold text-brand hover:underline">{v}</a> : <p className="text-[14px] font-semibold text-ink">{v}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
