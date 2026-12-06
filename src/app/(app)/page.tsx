import Link from "next/link";
import { q, HOJE } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { gerarCobrancas, getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { resumoMes, receitaMensal } from "@/lib/metricas";
import { brl, dataBR } from "@/lib/format";
import { Kpi } from "@/components/Kpi";
import { CartaoCobranca } from "@/components/Cobranca";
import { GraficoReceita } from "@/components/Graficos";
import { AtivarNotificacoes } from "@/components/AtivarNotificacoes";

export default async function Painel() {
  const u = await exigirUsuario();
  await gerarCobrancas();
  const cfg = await getConfig();
  const [r, receita, acoes, prazos] = await Promise.all([
    resumoMes(),
    receitaMensal(6),
    q<CobrancaView>(`${SELECT_COBRANCA} where b.status='pendente' and b.vencimento <= ${HOJE} + $1::int order by b.vencimento, i.nome`, [cfg.dias_aviso]),
    q<{ id: number; inquilino: string; kitnet: string; fim: string }>(`
      select c.id, i.nome inquilino, k.nome kitnet, (c.data_inicio + c.prazo_meses * interval '1 month')::date::text fim
      from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets k on k.id=c.kitnet_id
      where c.status='ativo' and (c.data_inicio + c.prazo_meses * interval '1 month')::date between ${HOJE} and ${HOJE} + 30
      order by fim`),
  ]);
  const ocup = r.kitnets ? Math.round((r.ocupadas / r.kitnets) * 100) : 0;
  const atrasados = acoes.filter((a) => a.dias < 0);
  const proximos = acoes.filter((a) => a.dias >= 0);
  const hora = Number(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hour12: false }));
  const saud = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-black/50">{saud}, {u.nome.split(" ")[0]} 👋</p>
          <h1 className="h1">Painel</h1>
        </div>
        <AtivarNotificacoes />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi titulo="Recebido no mês" valor={brl(r.recebido)} detalhe={`de ${brl(r.previsto)} previsto`} tom="bom" />
        <Kpi titulo="A receber no mês" valor={brl(r.a_receber)} detalhe={`${r.pagos_mes}/${r.total_mes} pagos`} />
        <Kpi titulo="Em atraso" valor={brl(r.em_atraso)} detalhe={`${r.inadimplentes} inquilino(s)`} tom={r.em_atraso > 0 ? "ruim" : "bom"} />
        <Kpi titulo="Ocupação" valor={`${ocup}%`} detalhe={`${r.ocupadas} de ${r.kitnets} kitnets`} tom={ocup < 80 ? "alerta" : "bom"} />
      </div>

      <section className="card">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-lg font-bold">🔔 O que fazer agora</h2>
          <Link href="/cobrancas" className="text-sm font-semibold text-verde-600">Ver todas →</Link>
        </div>
        {acoes.length === 0 && <p className="py-6 text-center text-black/50">Tudo em dia! Nenhuma cobrança vencendo. 🎉</p>}
        {atrasados.length > 0 && <h3 className="mt-3 text-xs font-bold uppercase text-red-700">Atrasados ({atrasados.length})</h3>}
        {atrasados.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={u.papel === "admin"} />)}
        {proximos.length > 0 && <h3 className="mt-3 text-xs font-bold uppercase text-amber-700">Vencendo ({proximos.length})</h3>}
        {proximos.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={u.papel === "admin"} />)}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="mb-3 text-lg font-bold">Receita — últimos 6 meses</h2>
          <GraficoReceita dados={receita} />
        </section>
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">📅 Prazo mínimo terminando</h2>
          {prazos.length === 0 ? <p className="text-sm text-black/50">Nenhum contrato completando o prazo nos próximos 30 dias.</p> :
            prazos.map((p) => (
              <Link key={p.id} href={`/contratos/${p.id}`} className="block border-b border-black/5 py-2 last:border-0">
                <div className="font-medium">{p.inquilino}</div>
                <div className="text-sm text-black/55">{p.kitnet} · {dataBR(p.fim)}</div>
              </Link>
            ))}
        </section>
      </div>
    </div>
  );
}
