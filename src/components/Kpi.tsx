export function Kpi({ titulo, valor, detalhe, tom = "neutro" }: { titulo: string; valor: string; detalhe?: string; tom?: "neutro" | "bom" | "ruim" | "alerta" }) {
  const cor = { neutro: "text-verde-900", bom: "text-verde-600", ruim: "text-red-700", alerta: "text-amber-700" }[tom];
  return (
    <div className="card">
      <div className="text-xs font-semibold uppercase tracking-wide text-black/50">{titulo}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${cor}`}>{valor}</div>
      {detalhe && <div className="mt-0.5 text-xs text-black/50">{detalhe}</div>}
    </div>
  );
}
