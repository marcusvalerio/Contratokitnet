import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { autentiqueAtivo } from "@/lib/autentique";
import { brl, dataBR, hojeISO, diasEntre } from "@/lib/format";
import { CartaoCobranca } from "@/components/Cobranca";
import { AcoesContrato } from "@/components/AcoesContrato";
import { FormReajuste, FormEncerrar } from "@/components/FormsContrato";

type C = {
  id: number; inquilino_id: number; nome: string; cpf: string | null; rg: string | null; telefone: string; email: string | null; contato_parente: string | null; endereco_anterior: string | null;
  kitnet: string; valor_aluguel: string; dia_vencimento: number; data_inicio: string; prazo_meses: number; data_saida: string | null; motivo_saida: string | null;
  taxa_fianca: string; taxa_situacao: string; taxa_data: string | null; local_assinatura: string | null; status: string;
  autentique_status: string | null; autentique_link: string | null;
};

export default async function Contrato({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const u = await exigirUsuario();
  const id = Number((await params).id);
  const { novo } = await searchParams;
  const c = await one<C>(`select c.*, c.data_inicio::text, c.data_saida::text, c.taxa_data::text, i.nome, i.cpf, i.rg, i.telefone, i.email, i.contato_parente, i.endereco_anterior, k.nome kitnet
    from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets k on k.id=c.kitnet_id where c.id=$1`, [id]);
  if (!c) notFound();
  const [cfg, cobs] = await Promise.all([getConfig(), q<CobrancaView>(`${SELECT_COBRANCA} where c.id=$1 and b.status<>'cancelado' order by b.vencimento desc`, [id])]);
  const admin = podeEditar(u);
  const hoje = hojeISO();
  const meses = Math.floor(diasEntre(c.data_inicio, c.data_saida ?? hoje) / 30.44);
  const pago = cobs.filter((b) => b.status === "pago").reduce((s, b) => s + Number(b.valor_pago ?? b.valor), 0);
  const dados = {
    locadora: { nome: cfg.locadora_nome, cpf: cfg.locadora_cpf, telefone: cfg.locadora_telefone }, endereco_imovel: cfg.endereco_imovel,
    inquilino: { nome: c.nome, cpf: c.cpf, rg: c.rg, telefone: c.telefone, contato_parente: c.contato_parente, endereco_anterior: c.endereco_anterior },
    kitnet: c.kitnet, valor: Number(c.valor_aluguel), dia: c.dia_vencimento, data_inicio: c.data_inicio, prazo_meses: c.prazo_meses,
    taxa_fianca: Number(c.taxa_fianca), taxa_situacao: c.taxa_situacao, taxa_data: c.taxa_data, local: c.local_assinatura || cfg.cidade_assinatura, multa_percent: Number(cfg.multa_percent),
  };
  const Info = ({ l, v }: { l: string; v: string }) => <div><div className="label">{l}</div><div className="font-medium">{v}</div></div>;

  return (
    <div className="space-y-5">
      {novo && <div className="card bg-aco-claro border-tinta">Contrato criado! Baixe o PDF ou envie para assinatura digital.</div>}
      <div>
        <Link href={`/inquilinos/${c.inquilino_id}`} className="text-sm text-tinta underline decoration-coral decoration-2 underline-offset-4">← {c.nome}</Link>
        <h1 className="titulo-tela">{c.kitnet} · {c.nome}</h1>
        <p className="text-tinta2">
          <span className={`badge mr-2 ${c.status === "ativo" ? "bg-pago-bg text-pago" : "bg-raso"}`}>{c.status}</span>
          {c.autentique_status && <span className="badge mr-2 bg-alerta-bg text-alerta">assinatura: {c.autentique_status}</span>}
          {c.data_saida && `Saiu em ${dataBR(c.data_saida)} (${c.motivo_saida ?? "—"})`}
        </p>
      </div>
      <section className="card grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Info l="Aluguel" v={brl(c.valor_aluguel)} />
        <Info l="Vencimento" v={`Todo dia ${c.dia_vencimento}`} />
        <Info l="Início" v={dataBR(c.data_inicio)} />
        <Info l="Permanência" v={`${meses} ${meses === 1 ? "mês" : "meses"}`} />
        <Info l="Prazo mínimo" v={`${c.prazo_meses} meses`} />
        <Info l="Taxa fiança" v={`${brl(c.taxa_fianca)} · ${{ pago: "paga", primeiro_aluguel: "c/ 1º aluguel", data_acordada: "até " + dataBR(c.taxa_data) }[c.taxa_situacao]}`} />
        <Info l="Total recebido" v={brl(pago)} />
        <Info l="Saída" v={c.data_saida ? dataBR(c.data_saida) : "—"} />
      </section>
      <section className="card">
        <h2 className="titulo-secao mb-3">Documento</h2>
        <AcoesContrato id={c.id} dados={dados} admin={admin} temEmail={Boolean(c.email)}
          autentique={{ ativo: autentiqueAtivo(), status: c.autentique_status, link: c.autentique_link }} />
      </section>
      {admin && c.status === "ativo" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <details className="card"><summary className="cursor-pointer font-bold">Reajustar valor / dia</summary><div className="mt-4"><FormReajuste id={c.id} valor={Number(c.valor_aluguel)} dia={c.dia_vencimento} /></div></details>
          <details className="card"><summary className="cursor-pointer font-bold text-atraso">Registrar saída do inquilino</summary><div className="mt-4"><FormEncerrar id={c.id} hoje={hoje} /></div></details>
        </div>
      )}
      <section className="card">
        <h2 className="titulo-secao mb-1">Cobranças</h2>
        {cobs.length === 0 && <p className="text-sm text-tinta2">Nenhuma cobrança.</p>}
        {cobs.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={admin} />)}
      </section>
    </div>
  );
}
