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

export function GraficoReceita({ dados, altura = 260 }: { dados: { mes: string; previsto: number; recebido: number }[]; altura?: number }) {
  const estreito = useEstreito();
  const d = estreito ? dados.slice(-4) : dados;
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={d} margin={{ left: -10, right: 4 }}>
        <CartesianGrid vertical={false} stroke="#e8e6df" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} interval="preserveStartEnd" minTickGap={8} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={tip} cursor={{ fill: "#2340c80d" }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="previsto" name="Previsto" fill="#f7f6f2" stroke="#8a8c94" strokeDasharray="4 3" radius={[3, 3, 0, 0]} />
        <Bar dataKey="recebido" name="Recebido" fill="#2340c8" radius={[3, 3, 0, 0]} />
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
        <CartesianGrid vertical={false} stroke="#e8e6df" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} domain={percent ? [0, 100] : undefined} tickFormatter={(v) => (percent ? `${v}%` : v)} />
        <Tooltip formatter={(v) => (percent ? `${v}%` : String(v))} />
        <Line type="linear" dataKey={chave} name={nome} stroke="#2340c8" strokeWidth={2.5} dot={{ r: 3, fill: "#2340c8" }} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
