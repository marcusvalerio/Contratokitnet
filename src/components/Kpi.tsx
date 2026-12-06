import { Regua, type Traco } from "./Regua";

export function FaixaKpi({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

function Valor({ v }: { v: string }) {
  const m = v.match(/^([+-]?)R\$\s?(.*?)(,\d\d)?$/);
  if (!m) return <>{v}</>;
  return <>{m[1]}<span className="mr-1 align-[.35em] text-[45%] font-normal text-tinta3">R$</span>{m[2]}<span className="text-[55%] text-tinta3">{m[3]}</span></>;
}

export function Kpi({ titulo, valor, detalhe, tom = "neutro", tracos, total, chip }: {
  titulo: string; valor: string; detalhe?: React.ReactNode; tom?: "neutro" | "bom" | "ruim" | "alerta";
  tracos?: Traco[]; total?: number; chip?: React.ReactNode;
}) {
  const cor = tom === "ruim" ? "text-atraso" : "text-tinta";
  return (
    <div className="card entra flex flex-col gap-4 !p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[14px] text-tinta2">{titulo}</div>
        {chip}
      </div>
      <div className={`kpi-valor text-[38px] font-medium leading-none tracking-[-.045em] ${cor}`}><Valor v={valor} /></div>
      {tracos && <Regua tracos={tracos} total={total} />}
      {detalhe && <div className="-mt-1 text-meta text-tinta2">{detalhe}</div>}
    </div>
  );
}
