import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plus, AlertTriangle, Check } from "lucide-react";
import { q, HOJE } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { gerarCobrancas, getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { resumoMes, receitaMensal } from "@/lib/metricas";
import { brl, dataBR } from "@/lib/format";
import { Kpi } from "@/components/Kpi";
import { Regua } from "@/components/Regua";
import { CartaoCobranca } from "@/components/Cobranca";
import { AtivarNotificacoes } from "@/components/AtivarNotificacoes";

const COR = { pago: "#ff4f00", atraso: "#e0241b", aberto: "#a3acb9", ocupada: "#111113" };

export default async function Painel() {
  const u = await exigirUsuario();
  await gerarCobrancas();
  const cfg = await getConfig();
  const [r, receita, acoes, prazos, mes, kits] = await Promise.all([
    resumoMes(),
    receitaMensal(12),
    q<CobrancaView>(`${SELECT_COBRANCA} where b.status='pendente' and b.vencimento <= ${HOJE} + $1::int order by b.vencimento, i.nome`, [cfg.dias_aviso]),
    q<{ id: number; inquilino: string; kitnet: string; fim: string }>(`
      select c.id, i.nome inquilino, k.nome kitnet, (c.data_inicio + c.prazo_meses * interval '1 month')::date::text fim
      from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets k on k.id=c.kitnet_id
      where c.status='ativo' and (c.data_inicio + c.prazo_meses * interval '1 month')::date between ${HOJE} and ${HOJE} + 30
      order by fim`),
    q<{ status: string; atrasada: boolean; nome: string }>(`
      select b.status, (b.status='pendente' and b.vencimento < ${HOJE}) atrasada, i.nome
      from cobrancas b join contratos c on c.id=b.contrato_id join inquilinos i on i.id=c.inquilino_id
      where b.competencia = date_trunc('month', ${HOJE}) and b.status<>'cancelado'
      order by (b.status='pago') desc, b.vencimento`),
    q<{ nome: string; ocupada: boolean }>(`select k.nome, exists(select 1 from contratos c where c.kitnet_id=k.id and c.status='ativo') ocupada from kitnets k where k.ativa order by 2 desc, k.nome`),
  ]);
  const ocup = r.kitnets ? Math.round((r.ocupadas / r.kitnets) * 100) : 0;
  const pct = r.previsto ? Math.round((r.recebido / r.previsto) * 100) : 0;
  const atrasados = acoes.filter((a) => a.dias < 0);
  const proximos = acoes.filter((a) => a.dias >= 0);
  const hora = Number(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hour12: false }));
  const saud = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const mesNome = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
  const tracoCob = mes.map((m) => ({ cor: m.status === "pago" ? COR.pago : m.atrasada ? COR.atraso : COR.aberto, titulo: `${m.nome}: ${m.status === "pago" ? "pago" : m.atrasada ? "atrasado" : "a vencer"}` }));
  const recebidoAno = receita.reduce((s, x) => s + x.recebido, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="text-[30px] font-light leading-[1.1] tracking-[-.04em] sm:text-[40px]">{saud}, <span className="font-medium">{u.nome.split(" ")[0]}</span></h1>
          <p className="mt-1 text-tinta2">{atrasados.length ? `${atrasados.length} cobrança(s) atrasada(s) pedindo atenção.` : proximos.length ? `${proximos.length} vencimento(s) nos próximos ${cfg.dias_aviso} dias.` : "Tudo em dia por aqui."}</p>
        </div>
        <div className="flex gap-2">
          <span className="btn-ghost pointer-events-none max-sm:hidden"><CalendarDays size={16} />{mesNome.charAt(0).toUpperCase() + mesNome.slice(1)}</span>
          {podeEditar(u) && <Link href="/cobrancas" className="btn-primary"><Plus size={16} />Lançar pagamento</Link>}
        </div>
      </div>
      <AtivarNotificacoes variante="banner" />

      <div className="grid gap-3 xl:grid-cols-4">
        <div className="rounded-[20px] bg-tinta p-6 text-cal xl:col-span-2 xl:row-span-1">
          <div className="flex items-center justify-between">
            <span className="rotulo !text-cal/55">Recebido em {mesNome.split(" ")[0]}</span>
            <span className="badge bg-coral font-semibold text-tinta">{pct}% do previsto</span>
          </div>
          <div className="kpi-valor mt-5 text-[54px] font-light leading-none tracking-[-.055em] sm:text-[76px]">{brl(r.recebido)}</div>
          <div className="mt-6"><Regua tracos={tracoCob} vazio="#ffffff1a" /></div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-meta text-cal/65">
            <span><b className="font-medium text-cal">{r.pagos_mes}</b> de {r.total_mes} pagos</span>
            <span>previsto <b className="font-medium text-cal">{brl(r.previsto)}</b></span>
            <span>12 meses <b className="font-medium text-cal">{brl(recebidoAno)}</b></span>
          </div>
        </div>
        <Kpi i={1} titulo="A receber" valor={r.a_receber} moeda tracos={tracoCob.filter((t) => t.cor !== COR.pago)}
          detalhe={<>{r.total_mes - r.pagos_mes} cobrança(s) em aberto</>} />
        <Kpi i={2} titulo="Em atraso" valor={r.em_atraso} moeda tom={r.em_atraso > 0 ? "ruim" : "neutro"}
          chip={r.inadimplentes ? <span className="badge bg-atraso-bg text-atraso"><AlertTriangle size={13} strokeWidth={2.4} />{r.inadimplentes}</span> : <span className="badge bg-pago-bg text-pago"><Check size={13} strokeWidth={3} />Zero</span>}
          tracos={tracoCob.filter((t) => t.cor === COR.atraso)} total={Math.max(r.total_mes, 1)}
          detalhe={r.inadimplentes ? `${r.inadimplentes} inquilino(s) devendo` : "Ninguém devendo"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="card ">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="titulo-secao">Receita · 12 meses</h2>
            </div>
            <div className="flex gap-4 text-meta text-tinta2">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-coral" />Recebido</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-aco" />Faltou</span>
            </div>
          </div>
          <div className="flex h-56 items-end gap-2" role="img" aria-label="Recebido e faltou nos últimos 12 meses">
            {receita.map((m) => { const max = Math.max(...receita.map((x) => x.previsto, 1), 1); return (
              <div key={m.mes} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${m.mes}: recebido ${brl(m.recebido)} de ${brl(m.previsto)}`}>
                <div className="flex w-full max-w-7 flex-col justify-end overflow-hidden rounded-[6px]" style={{ height: `${(Math.max(m.previsto, m.recebido) / max) * 100}%` }}>
                  <div className="bg-aco" style={{ flex: Math.max(0, m.previsto - m.recebido) }} /><div className="bg-coral" style={{ flex: m.recebido }} />
                </div>
                <span className="text-[11px] text-tinta3">{m.mes.slice(0, 3)}</span>
              </div>); })}
          </div>
        </section>

        <div className="grid gap-5">
        <Kpi i={4} titulo="Ocupação" valor={ocup} sufixo="%" tracos={kits.map((k) => ({ cor: k.ocupada ? COR.ocupada : "#DCD9D2", titulo: `${k.nome}: ${k.ocupada ? "ocupada" : "livre"}` }))}
          detalhe={`${r.ocupadas} de ${r.kitnets} kitnets ocupadas`} />
        <section className="card  flex flex-col">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="titulo-secao">Contrato completando prazo</h2>
            <span className="contagem">{prazos.length}</span>
          </div>
          {prazos.length === 0 ? <p className="my-auto py-8 text-center text-tinta2">Nenhum contrato completa o prazo mínimo nos próximos 30 dias.</p> :
            prazos.map((p) => (
              <Link key={p.id} href={`/contratos/${p.id}`} className="group flex items-center gap-3 border-b border-linha py-3 last:border-0">
                <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-cal mono text-[12px]">{p.kitnet.replace(/\D/g, "").slice(0, 3) || "K"}</span>
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{p.inquilino}</div><div className="text-meta text-tinta3">{p.kitnet} · {dataBR(p.fim)}</div></div>
                <ArrowUpRight size={16} className="text-tinta3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
        </section>
        </div>
      </div>

      <section className="card ">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="titulo-secao">O que fazer agora</h2>
          <Link href="/cobrancas" className="flex items-center gap-1 text-[14px] font-medium underline decoration-coral decoration-2 underline-offset-4">Todas as cobranças <ArrowUpRight size={15} /></Link>
        </div>
        {acoes.length === 0 && <p className="py-8 text-center text-tinta2">Tudo em dia. Nenhuma cobrança vencendo nos próximos {cfg.dias_aviso} dia(s).</p>}
        {atrasados.length > 0 && <h3 className="rotulo mt-4 flex items-center gap-2 !text-atraso">Atrasadas <span className="contagem">{atrasados.length}</span></h3>}
        {atrasados.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={podeEditar(u)} />)}
        {proximos.length > 0 && <h3 className="rotulo mt-5 flex items-center gap-2">Vencendo <span className="contagem">{proximos.length}</span></h3>}
        {proximos.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={podeEditar(u)} />)}
      </section>
    </div>
  );
}
