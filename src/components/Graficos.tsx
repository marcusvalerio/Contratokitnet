"use client";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell, LineChart, Line } from "recharts";

const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const tip = (v: unknown) => fmt(Number(v));

export function GraficoReceita({ dados, altura = 260 }: { dados: { mes: string; previsto: number; recebido: number }[]; altura?: number }) {
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={dados} margin={{ left: -10, right: 4 }}>
        <CartesianGrid vertical={false} stroke="#0000000d" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={tip} cursor={{ fill: "#2d6a4f0d" }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="previsto" name="Previsto" fill="#b3e6ca" radius={[6, 6, 0, 0]} />
        <Bar dataKey="recebido" name="Recebido" fill="#2d6a4f" radius={[6, 6, 0, 0]} />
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
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <LineChart data={dados} margin={{ left: -10, right: 8 }}>
        <CartesianGrid vertical={false} stroke="#0000000d" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} domain={percent ? [0, 100] : undefined} tickFormatter={(v) => (percent ? `${v}%` : v)} />
        <Tooltip formatter={(v) => (percent ? `${v}%` : String(v))} />
        <Line type="monotone" dataKey={chave} name={nome} stroke="#2d6a4f" strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
