import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, PartyPopper } from "lucide-react";
import { q, HOJE } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { gerarCobrancas, getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { brl } from "@/lib/format";
import { portasDoMes } from "@/lib/portas";
import { CartaoCobranca } from "@/components/Cobranca";
import { Porta, numeroKitnet } from "@/components/Porta";
import { EstadoVazio } from "@/components/EstadoVazio";
import { AtivarNotificacoes } from "@/components/AtivarNotificacoes";

/** Mês: a tela que fecha o mês. Total, as portas do prédio e a fila do que fazer (estratégia §3). */
export default async function Mes() {
  const u = await exigirUsuario();
  await gerarCobrancas();
  const cfg = await getConfig();
  const [portas, fila, pagas, [tot], conferir] = await Promise.all([
    portasDoMes(),
    q<CobrancaView>(`${SELECT_COBRANCA} where b.status='pendente' and b.vencimento <= ${HOJE} + $1::int order by b.vencimento, i.nome`, [cfg.dias_aviso]),
    q<CobrancaView>(`${SELECT_COBRANCA} where b.status='pago' and b.competencia = date_trunc('month', ${HOJE}) order by b.pago_em desc limit 6`),
    q<{ previsto: string; recebido: string; total: number; pagas: number }>(`select coalesce(sum(valor),0) previsto, coalesce(sum(least(valor_recebido, valor)),0) recebido,
      count(*)::int total, count(*) filter (where status='pago')::int pagas from cobrancas where competencia = date_trunc('month', ${HOJE}) and status<>'cancelado'`),
    q<{ id: number; kitnet: string; nome: string | null }>(`select v.id, k.nome kitnet, v.dados->>'nome' nome from convites v join kitnets k on k.id=v.kitnet_id where v.status='recebido' order by v.recebido_em`),
  ]);
  const editar = podeEditar(u);
  const previsto = Number(tot.previsto), recebido = Number(tot.recebido);
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
  const fechado = tot.total > 0 && tot.pagas === tot.total && fila.length === 0;
  const atrasadas = fila.filter((b) => b.dias < 0), vencendo = fila.filter((b) => b.dias >= 0);
  const contagem = (e: string) => portas.filter((p) => p.estado === e).length;

  if (portas.length === 0 && editar && u.empresa_id) redirect("/boas-vindas");
  if (portas.length === 0) return (
    <div className="card"><EstadoVazio titulo="Cadastre suas portas" texto="Comece pelas kitnets. Depois cada uma recebe um inquilino, por convite ou cadastro direto.">
      {editar && <Link href="/kitnets" className="btn-primary">Cadastrar kitnets</Link>}</EstadoVazio></div>
  );

  return (
    <div className="space-y-4">
      <header className="pt-2">
        <div className="rotulo first-letter:uppercase">{mes}</div>
        <h1 className="mt-2 text-[38px] font-light leading-none tracking-[-.045em] sm:text-[52px]">
          <span className="mono font-normal">{brl(recebido)}</span> <span className="text-[.5em] text-tinta2">de {brl(previsto)}</span>
        </h1>
        <p className="mt-2 text-tinta2">{fechado ? "Mês fechado. Todos os aluguéis entraram." : `${tot.pagas} de ${tot.total} pagas · faltam ${brl(Math.max(0, previsto - recebido))}`}</p>
      </header>
      <AtivarNotificacoes variante="banner" />

      <section className="card" aria-label="Portas do prédio">
        <div className="portas">
          {portas.map((p) => (
            <Link key={p.id} href={`/kitnets/${p.id}`}><Porta numero={numeroKitnet(p.nome)} estado={p.estado} detalhe={p.detalhe} /></Link>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-meta text-tinta2">
          <span>{contagem("paga")} pagas</span><span>{contagem("parcial")} parciais</span><span>{contagem("vence")} a vencer</span>
          <span className="text-atraso">{contagem("atrasada")} atrasadas</span><span>{contagem("vaga") + contagem("convite")} vagas</span>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="titulo-secao">O que fazer</h2>
            <span className="contagem">{fila.length}</span>
          </div>
          {fila.length === 0 && (fechado
            ? <div className="entra-vazio flex flex-col items-center gap-2 py-10 text-center"><PartyPopper size={28} className="text-coral" /><h3 className="titulo-secao">{mes.split(" ")[0]} fechado</h3><p className="text-tinta2">{brl(recebido)} de {brl(previsto)}. Nada pendente.</p></div>
            : <p className="py-10 text-center text-tinta2">Nada para agora. Os próximos vencimentos aparecem aqui {cfg.dias_aviso} dia(s) antes.</p>)}
          {atrasadas.length > 0 && <h3 className="rotulo mt-4 !text-atraso">Atrasadas</h3>}
          {atrasadas.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={editar} />)}
          {vencendo.length > 0 && <h3 className="rotulo mt-5">Vencendo</h3>}
          {vencendo.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={editar} />)}
        </section>

        <div className="space-y-4">
          {conferir.length > 0 && (
            <section className="card">
              <h2 className="titulo-secao mb-2">Cadastros para conferir</h2>
              {conferir.map((c) => (
                <Link key={c.id} href={`/convites/${c.id}`} className="flex min-h-12 items-center justify-between gap-3 border-b border-linha py-2 last:border-0">
                  <span><span className="mono mr-2 rounded-[6px] bg-cal px-1.5 text-[13px]">{numeroKitnet(c.kitnet)}</span>{c.nome ?? "Novo inquilino"}</span>
                  <ArrowUpRight size={16} className="text-tinta3" />
                </Link>
              ))}
            </section>
          )}
          <section className="card">
            <div className="mb-1 flex items-center justify-between"><h2 className="titulo-secao">Recebidos no mês</h2><Link href="/cobrancas?f=pagas" className="text-[14px] text-tinta2 underline underline-offset-4">Todos</Link></div>
            {pagas.length === 0 ? <p className="py-6 text-center text-tinta2">Nenhum aluguel recebido ainda neste mês.</p>
              : pagas.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={editar} compacto />)}
          </section>
        </div>
      </div>
    </div>
  );
}
