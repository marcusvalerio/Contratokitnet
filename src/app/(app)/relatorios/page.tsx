import Link from "next/link";
import { q, HOJE } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { receitaMensal } from "@/lib/metricas";
import { brl, dataBR, mesCurto } from "@/lib/format";
import { Kpi, FaixaKpi } from "@/components/Kpi";
import { GraficoReceita, GraficoPizza, GraficoLinha } from "@/components/Graficos";
import { Imprimir } from "@/components/Imprimir";

const PERIODOS = {
  semana: ["Esta semana", `date_trunc('week', ${HOJE})::date`, `(date_trunc('week', ${HOJE}) + interval '6 day')::date`],
  mes: ["Este mês", `date_trunc('month', ${HOJE})::date`, `(date_trunc('month', ${HOJE}) + interval '1 month - 1 day')::date`],
  mes_passado: ["Mês passado", `(date_trunc('month', ${HOJE}) - interval '1 month')::date`, `(date_trunc('month', ${HOJE}) - interval '1 day')::date`],
  ano: ["Este ano", `date_trunc('year', ${HOJE})::date`, `(date_trunc('year', ${HOJE}) + interval '1 year - 1 day')::date`],
} as const;

type Linha = { inquilino: string; kitnet: string; valor: string; data: string; forma?: string; dias?: number };

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await exigirUsuario();
  const { p: pp } = await searchParams;
  const p = (pp && pp in PERIODOS ? pp : "semana") as keyof typeof PERIODOS;
  const [rot, ini, fim] = PERIODOS[p];
  const P = `between ${ini} and ${fim}`;

  const [[k], receita, pont, formas, recebidos, vencendo, atrasados, porKitnet, mov] = await Promise.all([
    q<Record<string, string>>(`select
      ${ini}::text ini, ${fim}::text fim,
      coalesce((select sum(coalesce(valor_pago,valor)) from cobrancas where status='pago' and pago_em ${P}),0) recebido,
      (select count(*) from cobrancas where status='pago' and pago_em ${P}) n_pagos,
      coalesce((select sum(valor) from cobrancas where status<>'cancelado' and vencimento ${P}),0) previsto,
      coalesce((select sum(valor) from cobrancas where status='pago' and vencimento ${P}),0) previsto_pago,
      (select count(*) from cobrancas where status='pago' and vencimento ${P} and pago_em <= vencimento) pontuais,
      (select count(*) from cobrancas where status='pago' and vencimento ${P}) pagos_venc,
      coalesce((select sum(valor) from cobrancas where status='pendente' and vencimento < ${HOJE}),0) atraso_total,
      (select count(*) from kitnets where ativa) kitnets,
      (select count(*) from contratos where status='ativo') ocupadas,
      (select count(distinct inquilino_id) from contratos where status='ativo') inquilinos,
      coalesce((select avg(valor_aluguel) from contratos where status='ativo'),0) ticket,
      coalesce((select avg((coalesce(data_saida, ${HOJE}) - data_inicio) / 30.44) from contratos),0) permanencia,
      (select count(*) from contratos where data_inicio ${P}) entradas,
      (select count(*) from contratos where data_saida ${P}) saidas`),
    receitaMensal(12),
    q<{ mes: string; pct: string }>(`select date_trunc('month', vencimento)::date::text mes, round(100.0 * count(*) filter (where pago_em <= vencimento) / nullif(count(*),0)) pct
      from cobrancas where status='pago' and vencimento >= date_trunc('month', ${HOJE}) - interval '11 month' group by 1 order by 1`),
    q<{ forma: string; n: number }>(`select coalesce(forma_pagamento,'—') forma, count(*)::int n from cobrancas where status='pago' and pago_em ${P} group by 1 order by 2 desc`),
    q<Linha>(`select i.nome inquilino, kt.nome kitnet, coalesce(b.valor_pago,b.valor) valor, b.pago_em::text data, b.forma_pagamento forma
      from cobrancas b join contratos c on c.id=b.contrato_id join inquilinos i on i.id=c.inquilino_id join kitnets kt on kt.id=c.kitnet_id
      where b.status='pago' and b.pago_em ${P} order by b.pago_em`),
    q<Linha>(`select i.nome inquilino, kt.nome kitnet, b.valor, b.vencimento::text data
      from cobrancas b join contratos c on c.id=b.contrato_id join inquilinos i on i.id=c.inquilino_id join kitnets kt on kt.id=c.kitnet_id
      where b.status='pendente' and b.vencimento >= ${HOJE} and b.vencimento <= ${fim} order by b.vencimento`),
    q<Linha>(`select i.nome inquilino, kt.nome kitnet, b.valor, b.vencimento::text data, (${HOJE} - b.vencimento)::int dias
      from cobrancas b join contratos c on c.id=b.contrato_id join inquilinos i on i.id=c.inquilino_id join kitnets kt on kt.id=c.kitnet_id
      where b.status='pendente' and b.vencimento < ${HOJE} order by b.vencimento`),
    q<{ kitnet: string; recebido: string; meses_ocupada: number }>(`select kt.nome kitnet,
        coalesce(sum(coalesce(b.valor_pago,b.valor)) filter (where b.status='pago' and b.pago_em >= ${HOJE} - 365),0) recebido,
        count(distinct b.competencia) filter (where b.competencia >= date_trunc('month', ${HOJE}) - interval '11 month' and b.status<>'cancelado')::int meses_ocupada
      from kitnets kt left join contratos c on c.kitnet_id=kt.id left join cobrancas b on b.contrato_id=c.id
      where kt.ativa group by kt.nome order by recebido desc`),
    q<{ tipo: string; inquilino: string; kitnet: string; data: string; motivo: string | null }>(`
      select 'Entrada' tipo, i.nome inquilino, kt.nome kitnet, c.data_inicio::text data, null motivo from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets kt on kt.id=c.kitnet_id where c.data_inicio ${P}
      union all
      select 'Saída', i.nome, kt.nome, c.data_saida::text, c.motivo_saida from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets kt on kt.id=c.kitnet_id where c.data_saida ${P}
      order by data`),
  ]);
  const n = (s: string) => Number(s);
  const taxaReceb = n(k.previsto) ? Math.round((n(k.previsto_pago) / n(k.previsto)) * 100) : null;
  const pontPct = n(k.pagos_venc) ? Math.round((n(k.pontuais) / n(k.pagos_venc)) * 100) : null;
  const ocup = n(k.kitnets) ? Math.round((n(k.ocupadas) / n(k.kitnets)) * 100) : 0;
  const CORES = ["#1B1B1F", "#FD754D", "#C0B8E8", "#8B8B93", "#E4E1DA"];
  const Lista = ({ titulo, itens, vazio, extra }: { titulo: string; itens: Linha[]; vazio: string; extra: (l: Linha) => string }) => (
    <div className="card">
      <h3 className="mb-2 flex items-center gap-2 font-bold">{titulo} <span className="contagem">{itens.length}</span></h3>
      {itens.length === 0 ? <p className="text-sm text-tinta2">{vazio}</p> : (
        <table className="tabela"><tbody>
          {itens.map((l, i) => <tr key={i}><td><div className="font-medium">{l.inquilino}</div><div className="text-xs text-tinta2">{l.kitnet} · {extra(l)}</div></td><td className="text-right font-semibold tabular-nums">{brl(l.valor)}</td></tr>)}
        </tbody></table>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="titulo-tela">Relatórios</h1><p className="text-sm text-tinta2">{rot}: {dataBR(k.ini)} a {dataBR(k.fim)}</p></div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {Object.entries(PERIODOS).map(([key, [r]]) => (
            <Link key={key} href={`/relatorios?p=${key}`} className="filtro" aria-current={key === p}>{r}</Link>
          ))}
          <Imprimir />
        </div>
      </div>

      <div className="space-y-3"><FaixaKpi>
        <Kpi titulo="Recebido" valor={brl(k.recebido)} detalhe={`${k.n_pagos} pagamento(s)`} tom="bom" />
        <Kpi titulo="Previsto (vencimentos)" valor={brl(k.previsto)} detalhe={taxaReceb == null ? "—" : `${taxaReceb}% já recebido`} />
        <Kpi titulo="Pontualidade" valor={pontPct == null ? "Sem dados" : `${pontPct}%`} detalhe={pontPct == null ? "nenhum vencimento pago no período" : "pagos até o vencimento"} tom={pontPct != null && pontPct < 70 ? "alerta" : "bom"} />
        <Kpi titulo="Em atraso (total)" valor={brl(k.atraso_total)} detalhe={`${atrasados.length} cobrança(s)`} tom={n(k.atraso_total) ? "ruim" : "bom"} />
</FaixaKpi><FaixaKpi>
        <Kpi titulo="Ocupação" valor={`${ocup}%`} detalhe={`${k.ocupadas}/${k.kitnets} kitnets`} />
        <Kpi titulo="Inquilinos ativos" valor={k.inquilinos} detalhe={`aluguel médio ${brl(k.ticket)}`} />
        <Kpi titulo="Permanência média" valor={`${Number(k.permanencia).toFixed(1)} meses`} />
        <Kpi titulo="Entradas / saídas" valor={`${k.entradas} / ${k.saidas}`} detalhe="no período" />
</FaixaKpi></div>

      <section className="grid gap-4 lg:grid-cols-3">
        <Lista titulo="Recebidos" itens={recebidos} vazio="Nenhum pagamento no período." extra={(l) => `${dataBR(l.data)} · ${l.forma ?? ""}`} />
        <Lista titulo="Ainda vão vencer" itens={vencendo} vazio="Nada vencendo até o fim do período." extra={(l) => `vence ${dataBR(l.data)}`} />
        <Lista titulo="Atrasados" itens={atrasados} vazio="Ninguém em atraso." extra={(l) => `venceu ${dataBR(l.data)} · ${l.dias}d`} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2"><h2 className="titulo-secao mb-3">Receita dos últimos 12 meses</h2><GraficoReceita dados={receita} /></section>
        <section className="card"><h2 className="titulo-secao mb-3">Formas de pagamento</h2>
          <GraficoPizza dados={formas.map((f, i) => ({ nome: f.forma, valor: f.n, cor: CORES[i % CORES.length] }))} /></section>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card"><h2 className="titulo-secao mb-3">Pontualidade por mês</h2>
          <GraficoLinha percent chave="pct" nome="Em dia" dados={pont.map((x) => ({ mes: mesCurto(x.mes), pct: Number(x.pct) }))} /><p className="mt-2 text-meta text-tinta2">Percentual de aluguéis pagos até o vencimento, por mês de vencimento.</p></section>
        <section className="card"><h2 className="titulo-secao mb-2">Por kitnet, últimos 12 meses</h2>
          <table className="tabela"><thead><tr><th>Kitnet</th><th className="text-right">Meses</th><th className="text-right">Recebido</th></tr></thead>
            <tbody>{porKitnet.map((x) => <tr key={x.kitnet}><td>{x.kitnet}</td><td className="text-right tabular-nums">{x.meses_ocupada}</td><td className="text-right font-semibold tabular-nums">{brl(x.recebido)}</td></tr>)}</tbody></table>
        </section>
      </div>
      {mov.length > 0 && (
        <section className="card"><h2 className="titulo-secao mb-2">Entradas e saídas no período</h2>
          <table className="tabela"><tbody>{mov.map((m, i) => <tr key={i}><td><span className={`badge ${m.tipo === "Entrada" ? "bg-pago-bg text-pago" : "bg-atraso-bg text-atraso"}`}>{m.tipo}</span></td><td>{m.inquilino}</td><td>{m.kitnet}</td><td>{dataBR(m.data)}</td><td className="text-tinta2">{m.motivo ?? ""}</td></tr>)}</tbody></table>
        </section>
      )}
    </div>
  );
}
