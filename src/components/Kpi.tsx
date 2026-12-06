import { Regua, type Traco } from "./Regua";
import { Contador } from "./Movimento";

export function FaixaKpi({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function Kpi({ titulo, valor, moeda, sufixo, detalhe, tom = "neutro", tracos, total, chip, i = 0 }: {
  titulo: string; valor: number | string; moeda?: boolean; sufixo?: string; detalhe?: React.ReactNode; tom?: "neutro" | "ruim" | "bom" | "alerta";
  tracos?: Traco[]; total?: number; chip?: React.ReactNode; i?: number;
}) {
  return (
    <div className="card sobe ergue flex flex-col gap-4 !p-5" style={{ ["--i" as string]: i }}>
      <div className="flex items-center justify-between gap-2"><div className="text-[14px] text-tinta2">{titulo}</div>{chip}</div>
      <div className={`kpi-valor text-[38px] font-medium leading-none tracking-[-.045em] ${tom === "ruim" ? "text-atraso" : "text-tinta"}`}>{typeof valor === "number" ? <Contador valor={valor} moeda={moeda} sufixo={sufixo} /> : valor}</div>
      {tracos && <Regua tracos={tracos} total={total} />}
      {detalhe && <div className="-mt-1 text-meta text-tinta2">{detalhe}</div>}
    </div>
  );
}
