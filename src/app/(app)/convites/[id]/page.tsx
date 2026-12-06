import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { dataBR } from "@/lib/format";
import { cpfValido } from "@/lib/convite";
import { FormAcao, Campo } from "@/components/FormAcao";
import { BotaoAcao } from "@/components/Botoes";
import { aprovarConvite, recusarConvite } from "../../actions";

type D = { nome?: string; cpf?: string; rg?: string; telefone?: string; email?: string; nome_pix?: string; contato_parente?: string; endereco_anterior?: string; profissao?: string };

/** A Beth confere o que o inquilino mandou, corrige se precisar e aprova; o contrato abre já preenchido. */
export default async function Conferir({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const id = Number((await params).id);
  const c = await one<{ id: number; status: string; dados: D | null; kitnet: string; recebido_em: string | null; aceite_em: string | null }>(
    "select v.id, v.status, v.dados, k.nome kitnet, v.recebido_em::text, v.aceite_em::text from convites v join kitnets k on k.id=v.kitnet_id where v.id=$1", [id]);
  if (!c || c.status !== "recebido" || !c.dados) notFound();
  const d = c.dados;
  const alertaCpf = d.cpf && !cpfValido(d.cpf);
  return (
    <div className="space-y-4">
      <Link href="/kitnets" className="text-[14px] text-tinta2 underline underline-offset-4">Kitnets</Link>
      <div>
        <div className="rotulo">{c.kitnet} · chegou {dataBR(c.recebido_em)}</div>
        <h1 className="titulo-tela mt-1">Conferir cadastro</h1>
        <p className="mt-1 text-tinta2">O inquilino preencheu e aceitou o uso dos dados em {dataBR(c.aceite_em)}. Corrija o que precisar e aprove.</p>
      </div>
      <FormAcao action={aprovarConvite} botao="Aprovar e gerar contrato" className="card space-y-4">
        <input type="hidden" name="convite_id" value={c.id} />
        <Campo label="Nome completo *"><input className="input" name="nome" defaultValue={d.nome} required /></Campo>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo label={alertaCpf ? "CPF (confira: dígitos não batem)" : "CPF"}><input className={`input ${alertaCpf ? "!border-atraso-forte" : ""}`} name="cpf" defaultValue={d.cpf} /></Campo>
          <Campo label="RG"><input className="input" name="rg" defaultValue={d.rg} /></Campo>
          <Campo label="WhatsApp *"><input className="input" name="telefone" defaultValue={d.telefone} required /></Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="E-mail"><input className="input" name="email" defaultValue={d.email} /></Campo>
          <Campo label="Nome que aparece no Pix"><input className="input" name="nome_pix" defaultValue={d.nome_pix || d.nome} /></Campo>
          <Campo label="Contato de emergência"><input className="input" name="contato_parente" defaultValue={d.contato_parente} /></Campo>
          <Campo label="Endereço anterior"><input className="input" name="endereco_anterior" defaultValue={d.endereco_anterior} /></Campo>
        </div>
        <Campo label="Observações"><textarea className="input min-h-20" name="observacoes" defaultValue={d.profissao ? `Profissão: ${d.profissao}` : ""} /></Campo>
      </FormAcao>
      <BotaoAcao className="btn-danger" acao={recusarConvite.bind(null, c.id)} confirmar="Recusar este cadastro? Os dados enviados serão apagados.">Recusar e apagar dados</BotaoAcao>
    </div>
  );
}
