/** Faixa de KPIs: uma placa só, dividida por filetes (sem card por número). */
export function FaixaKpi({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 overflow-hidden rounded-[10px] border border-borda bg-white lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none [&>*]:border-linha max-lg:[&>*:nth-child(odd)]:border-r max-lg:[&>*:nth-child(n+3)]:border-t lg:[&>*+*]:border-l">{children}</div>;
}

function Valor({ v }: { v: string }) {
  const m = v.match(/^R\$\s?(.*)$/);
  if (!m) return <>{v}</>;
  return <><span className="mr-1 text-[60%] font-semibold">R$</span>{m[1]}</>;
}

export function Kpi({ titulo, valor, detalhe, tom = "neutro" }: { titulo: string; valor: string; detalhe?: string; tom?: "neutro" | "bom" | "ruim" | "alerta" }) {
  const cor = { neutro: "text-tinta", bom: "text-pago", ruim: "text-atraso", alerta: "text-alerta" }[tom];
  return (
    <div className="relative p-4">
      {tom === "ruim" && <span className="absolute inset-y-0 left-0 w-1 bg-atraso" aria-hidden />}
      <div className="text-meta font-semibold text-tinta2">{titulo}</div>
      <div className={`kpi-valor mt-1 text-[26px] font-extrabold leading-8 sm:text-[32px] sm:leading-9 ${cor}`} style={{ fontVariationSettings: '"wdth" 112' }}><Valor v={valor} /></div>
      {detalhe && <div className="mt-0.5 text-meta text-tinta2">{detalhe}</div>}
    </div>
  );
}
