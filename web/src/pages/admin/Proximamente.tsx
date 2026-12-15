import { Card, PageHeader } from '../../components/ui'

export default function Proximamente({ titulo }: { titulo: string }) {
  return (
    <div>
      <PageHeader titulo={titulo} crumbs={[{ label: titulo }]} />
      <Card><p className="py-6 text-center text-muted">Este módulo se habilita en una próxima fase del desarrollo.</p></Card>
    </div>
  )
}
