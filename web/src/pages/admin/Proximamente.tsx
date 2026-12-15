export default function Proximamente({ titulo }: { titulo: string }) {
  return (
    <div className="card p-10 text-center">
      <h1 className="text-xl font-bold text-choco-800">{titulo}</h1>
      <p className="mt-2 text-slate-500">Este módulo se habilita en una próxima fase del desarrollo.</p>
    </div>
  )
}
