import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { q, one } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { portasDoMes } from "@/lib/portas";
import { brl, dataBR } from "@/lib/format";
import { Porta, numeroKitnet } from "@/components/Porta";
import { CartaoCobranca } from "@/components/Cobranca";
import { GerarConvite } from "@/components/Convite";
import { FormKitnet } from "@/components/FormKitnet";
import { BotaoAcao } from "@/components/Botoes";
import { excluirKitnet, cancelarConvite } from "../../actions";

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirUsuario();
  const id = Number((await params).id);
  const [portas, k, cfg] = await Promise.all([
    portasDoMes(),
    one<{ id: number; nome: string; descricao: string | null; valor_sugerido: string | null; ativa: boolean; valor: string | null; desde: string | null; inquilino_id: number | null; ultima_saida: string | null }>(
      `select k.*, c.valor_aluguel valor, c.data_inicio::text desde, c.inquilino_id, (select max(data_saida)::text from contratos x where x.kitnet_id=k.id) ultima_saida
       from kitnets k left join contratos c on c.kitnet_id=k.id and c.status='ativo' where k.id=$1`, [id]),
    getConfig(),
  ]);
  const p = portas.find((x) => x.id === id);
  if (!k || !p) notFound();
  const editar = podeEditar(u);
  const cobs = p.contrato_id ? await q<CobrancaView>(`${SELECT_COBRANCA} where b.contrato_id=$1 and b.status<>'cancelado' order by b.vencimento desc limit 6`, [p.contrato_id]) : [];
  return (
    <div className="space-y-4">
      <Link href="/kitnets" className="text-[14px] text-tinta2 underline underline-offset-4">Kitnets</Link>
      <div className="card flex flex-wrap items-center gap-5">
        <div className="w-24"><Porta numero={numeroKitnet(k.nome)} estado={p.estado} detalhe={p.detalhe} /></div>
        <div className="min-w-0 flex-1">
          <h1 className="titulo-tela">{k.nome}</h1>
          {k.descricao && <p className="text-tinta2">{k.descricao}</p>}
          <p className="mt-1 text-tinta2">
            {p.contrato_id ? <>Alugada para <Link className="font-medium text-tinta underline underline-offset-4" href={`/inquilinos/${k.inquilino_id}`}>{p.inquilino}</Link> desde {dataBR(k.desde)} · <span className="mono">{brl(k.valor)}</span></>
              : <>{k.ultima_saida ? `Vaga desde ${dataBR(k.ultima_saida)}` : "Nunca alugada"}{k.valor_sugerido && <> · sugerido <span className="mono">{brl(k.valor_sugerido)}</span></>}</>}
          </p>
        </div>
        {p.contrato_id && <Link href={`/contratos/${p.contrato_id}`} className="btn-ghost">Contrato <ArrowUpRight size={16} /></Link>}
      </div>

      {!p.contrato_id && editar && (
        <section className="card space-y-4">
          <h2 className="titulo-secao">Novo inquilino</h2>
          {p.convite === "recebido" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-aco-claro p-4">
              <span>O cadastro chegou. Confira antes de gerar o contrato.</span>
              <Link href={`/convites/${p.convite_id}`} className="btn-primary">Conferir cadastro</Link>
            </div>
          ) : (
            <>
              <GerarConvite kitnetId={k.id} kitnet={k.nome} temAberto={p.convite === "aberto"} />
              {p.convite === "aberto" && <BotaoAcao className="text-[14px] text-atraso underline underline-offset-4" acao={cancelarConvite.bind(null, p.convite_id!)} ok="Convite cancelado">Cancelar convite enviado</BotaoAcao>}
            </>
          )}
          <p className="text-meta text-tinta2">Prefere digitar você mesma? <Link href={`/inquilinos/novo`} className="underline underline-offset-4">Cadastrar direto</Link></p>
        </section>
      )}

      {cobs.length > 0 && (
        <section className="card">
          <h2 className="titulo-secao mb-1">Últimas cobranças</h2>
          {cobs.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={editar} />)}
        </section>
      )}

      {editar && (
        <div className="flex flex-wrap items-center gap-4">
          <FormKitnet k={k} />
          {!p.contrato_id && <BotaoAcao className="text-[14px] text-atraso underline underline-offset-4" acao={excluirKitnet.bind(null, k.id)} confirmar={`Remover ${k.nome}?`}>Remover kitnet</BotaoAcao>}
        </div>
      )}
    </div>
  );
}
