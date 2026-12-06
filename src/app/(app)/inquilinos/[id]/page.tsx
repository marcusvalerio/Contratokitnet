import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { getConfig, SELECT_COBRANCA, linkWhatsApp, type CobrancaView } from "@/lib/dados";
import { brl, dataBR } from "@/lib/format";
import { CartaoCobranca } from "@/components/Cobranca";
import { BotaoWhats, BotaoAcao } from "@/components/Botoes";
import { Kpi } from "@/components/Kpi";
import { excluirInquilino } from "../../actions";

type Inq = { id: number; nome: string; cpf: string; rg: string; telefone: string; email: string; contato_parente: string; endereco_anterior: string; observacoes: string };
type Ct = { id: number; kitnet: string; valor_aluguel: string; data_inicio: string; data_saida: string | null; status: string; motivo_saida: string | null };

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const u = await exigirUsuario();
  const id = Number((await params).id);
  const { novo } = await searchParams;
  const i = await one<Inq>("select * from inquilinos where id=$1", [id]);
  if (!i) notFound();
  const [cfg, contratos, cobs, [st]] = await Promise.all([
    getConfig(),
    q<Ct>("select c.id, k.nome kitnet, c.valor_aluguel, c.data_inicio::text, c.data_saida::text, c.status, c.motivo_saida from contratos c join kitnets k on k.id=c.kitnet_id where c.inquilino_id=$1 order by c.data_inicio desc", [id]),
    q<CobrancaView>(`${SELECT_COBRANCA} where i.id=$1 and b.status<>'cancelado' and b.vencimento <= (now() at time zone 'America/Sao_Paulo')::date + 40 order by b.vencimento desc limit 24`, [id]),
    q<{ pago: string; n_pagos: number; em_dia: number }>(`select coalesce(sum(coalesce(b.valor_pago,b.valor)),0) pago, count(*)::int n_pagos, count(*) filter (where b.pago_em <= b.vencimento)::int em_dia
      from cobrancas b join contratos c on c.id=b.contrato_id where c.inquilino_id=$1 and b.status='pago'`, [id]),
  ]);
  const ativo = contratos.find((c) => c.status === "ativo");
  const admin = u.papel === "admin";
  const pont = st.n_pagos ? Math.round((st.em_dia / st.n_pagos) * 100) : null;
  const Info = ({ l, v }: { l: string; v?: string | null }) => <div><div className="label">{l}</div><div>{v || "—"}</div></div>;

  return (
    <div className="space-y-5">
      {novo && !ativo && admin && (
        <div className="card flex flex-wrap items-center justify-between gap-3 bg-verde-50 ring-verde-200">
          <span>✅ Inquilino cadastrado! Próximo passo: criar o contrato.</span>
          <Link href={`/contratos/novo?inquilino=${id}`} className="btn-primary">Criar contrato</Link>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="h1">{i.nome}</h1>
          <p className="text-black/55">{ativo ? `Mora na ${ativo.kitnet} desde ${dataBR(ativo.data_inicio)}` : "Sem contrato ativo"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BotaoWhats href={linkWhatsApp(i.telefone, `Olá ${i.nome.split(" ")[0]}!`)} rotulo="Conversar" />
          {admin && <Link href={`/inquilinos/${id}/editar`} className="btn-ghost">Editar</Link>}
          {admin && !ativo && <Link href={`/contratos/novo?inquilino=${id}`} className="btn-primary">Novo contrato</Link>}
          {admin && contratos.length === 0 && <BotaoAcao className="btn-danger" acao={excluirInquilino.bind(null, id)} confirmar="Excluir este inquilino?">Excluir</BotaoAcao>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi titulo="Aluguel atual" valor={ativo ? brl(ativo.valor_aluguel) : "—"} />
        <Kpi titulo="Total pago" valor={brl(st.pago)} detalhe={`${st.n_pagos} pagamento(s)`} tom="bom" />
        <Kpi titulo="Pontualidade" valor={pont == null ? "—" : `${pont}%`} detalhe="pagos até o vencimento" tom={pont == null ? "neutro" : pont >= 80 ? "bom" : "alerta"} />
        <Kpi titulo="Em atraso" valor={String(cobs.filter((b) => b.status === "pendente" && b.dias < 0).length)} tom={cobs.some((b) => b.status === "pendente" && b.dias < 0) ? "ruim" : "bom"} />
      </div>

      <section className="card grid gap-4 sm:grid-cols-3">
        <Info l="CPF" v={i.cpf} /><Info l="RG" v={i.rg} /><Info l="WhatsApp" v={i.telefone} />
        <Info l="E-mail" v={i.email} /><Info l="Contato de parente" v={i.contato_parente} /><Info l="Endereço anterior" v={i.endereco_anterior} />
        {i.observacoes && <div className="sm:col-span-3"><Info l="Observações" v={i.observacoes} /></div>}
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-bold">Contratos</h2>
        {contratos.length === 0 && <p className="text-sm text-black/50">Nenhum contrato.</p>}
        {contratos.map((c) => (
          <Link key={c.id} href={`/contratos/${c.id}`} className="flex justify-between border-b border-black/5 py-2.5 last:border-0">
            <div><div className="font-medium">{c.kitnet} · {brl(c.valor_aluguel)}</div>
              <div className="text-sm text-black/55">{dataBR(c.data_inicio)} → {c.data_saida ? dataBR(c.data_saida) : "atual"}{c.motivo_saida && ` · ${c.motivo_saida}`}</div></div>
            <span className={`badge self-center ${c.status === "ativo" ? "bg-verde-100 text-verde-700" : "bg-black/5"}`}>{c.status}</span>
          </Link>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-1 text-lg font-bold">Pagamentos</h2>
        {cobs.length === 0 && <p className="text-sm text-black/50">Nenhuma cobrança ainda.</p>}
        {cobs.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={admin} />)}
      </section>
    </div>
  );
}
