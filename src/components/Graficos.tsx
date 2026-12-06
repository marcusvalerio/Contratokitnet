"use client";
import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell, LineChart, Line } from "recharts";

const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const tip = (v: unknown) => fmt(Number(v));

function useEstreito() {
  const [e, setE] = useState(false);
  useEffect(() => { const m = matchMedia("(max-width: 520px)"); const f = () => setE(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return e;
}

function DicaReceita({ active, payload, label }: { active?: boolean; payload?: { payload: { previsto: number; recebido: number } }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const L = ({ cor, v, t }: { cor: string; v: number; t: string }) => (
    <div className="flex items-center gap-2"><i className="h-4 w-[3px] rounded" style={{ background: cor }} /><span className="text-[17px] font-medium tracking-[-.03em] tabular-nums">{fmt(v)}</span><span className="text-[12px] text-tinta3">{t}</span></div>
  );
  return (
    <div className="space-y-1 rounded-[14px] border border-borda bg-white px-3.5 py-3 shadow-[0_12px_30px_-12px_#0004]">
      <div className="rotulo mb-1">{label}</div>
      <L cor="#ff4f00" v={d.recebido} t="recebido" />
      <L cor="#a3acb9" v={Math.max(0, d.previsto - d.recebido)} t="faltou" />
    </div>
  );
}

export function GraficoReceita({ dados, altura = 280 }: { dados: { mes: string; previsto: number; recebido: number }[]; altura?: number }) {
  const estreito = useEstreito();
  const d = (estreito ? dados.slice(-6) : dados).map((x) => ({ ...x, falta: Math.max(0, x.previsto - x.recebido) }));
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={d} margin={{ left: -14, right: 0, top: 8 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="#e4e2dc" strokeDasharray="2 4" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} tick={{ fill: "#8B8B93" }} interval={0} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "#8B8B93", fontFamily: "Geist Mono" }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <Tooltip content={<DicaReceita />} cursor={{ fill: "#1111130a", radius: 8 } as object} />
        <Bar dataKey="recebido" stackId="a" fill="#ff4f00" radius={[0, 0, 6, 6]} />
        <Bar dataKey="falta" stackId="a" fill="#a3acb9" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GraficoPizza({ dados, altura = 220 }: { dados: { nome: string; valor: number; cor: string }[]; altura?: number }) {
  const total = dados.reduce((s, d) => s + d.valor, 0);
  if (!total) return <p className="py-10 text-center text-sm text-black/40">Sem dados no período</p>;
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <PieChart>
        <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
          {dados.map((d) => <Cell key={d.nome} fill={d.cor} />)}
        </Pie>
        <Tooltip />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function GraficoLinha({ dados, chave, nome, percent, altura = 220 }: { dados: Record<string, string | number>[]; chave: string; nome: string; percent?: boolean; altura?: number }) {
  const estreito = useEstreito();
  if (estreito) dados = dados.slice(-6);
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <LineChart data={dados} margin={{ left: -10, right: 8 }}>
        <CartesianGrid vertical={false} stroke="#e4e2dc" strokeDasharray="2 4" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} domain={percent ? [0, 100] : undefined} tickFormatter={(v) => (percent ? `${v}%` : v)} />
        <Tooltip formatter={(v) => (percent ? `${v}%` : String(v))} />
        <Line type="linear" dataKey={chave} name={nome} stroke="#111113" strokeWidth={2.5} dot={{ r: 3, fill: "#111113" }} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
