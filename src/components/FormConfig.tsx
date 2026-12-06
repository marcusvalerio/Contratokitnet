"use client";
import { FormAcao, Campo } from "./FormAcao";
import { salvarConfig, criarUsuario } from "@/app/(app)/actions";
import type { Config } from "@/lib/dados";

export function FormConfig({ c }: { c: Config & { locadora_email: string | null } }) {
  const T = ({ n, l }: { n: keyof Config | "locadora_email"; l: string }) => <Campo label={l}><input className="input" name={n} defaultValue={(c[n as keyof typeof c] as string) ?? ""} /></Campo>;
  return (
    <FormAcao action={salvarConfig} botao="Salvar ajustes" className="space-y-5">
      <section className="card space-y-4">
        <h2 className="titulo-secao">Locadora e imóvel</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <T n="locadora_nome" l="Nome da locadora" /><T n="locadora_cpf" l="CPF" />
          <T n="locadora_telefone" l="Telefone" /><T n="locadora_email" l="E-mail (assina na Autentique)" />
          <T n="cidade_assinatura" l="Cidade (local de assinatura)" /><T n="chave_pix" l="Chave Pix (vai nas mensagens)" />
        </div>
        <Campo label="Endereço das kitnets"><input className="input" name="endereco_imovel" defaultValue={c.endereco_imovel} /></Campo>
      </section>
      <section className="card space-y-4">
        <h2 className="titulo-secao">Cobrança</h2>
        <div className="grid grid-cols-3 gap-4">
          <Campo label="Multa (%)"><input className="input" name="multa_percent" inputMode="decimal" defaultValue={c.multa_percent} /></Campo>
          <Campo label="Juros ao dia (%)"><input className="input" name="juros_dia_percent" inputMode="decimal" defaultValue={c.juros_dia_percent} /></Campo>
          <Campo label="Avisar com (dias)"><input className="input" name="dias_aviso" type="number" min={0} max={10} defaultValue={c.dias_aviso} /></Campo>
        </div>
      </section>
      <section className="card space-y-4">
        <h2 className="titulo-secao">Mensagens de WhatsApp</h2>
        <p className="text-xs text-tinta2">Use: <code>{"{nome} {kitnet} {valor} {vencimento} {quando} {dias} {competencia} {pix}"}</code></p>
        <Campo label="Lembrete (antes de vencer)"><textarea className="input min-h-24" name="msg_lembrete" defaultValue={c.msg_lembrete} /></Campo>
        <Campo label="Cobrança (atrasado)"><textarea className="input min-h-24" name="msg_atraso" defaultValue={c.msg_atraso} /></Campo>
        <Campo label="Recibo (depois de pagar)"><textarea className="input min-h-20" name="msg_recibo" defaultValue={c.msg_recibo} /></Campo>
      </section>
    </FormAcao>
  );
}

export function FormUsuario() {
  return (
    <FormAcao action={criarUsuario} botao="Criar acesso" limpar>
      <div className="grid gap-3 sm:grid-cols-4">
        <Campo label="Nome"><input className="input" name="nome" required /></Campo>
        <Campo label="E-mail"><input className="input" type="email" name="email" required /></Campo>
        <Campo label="Senha"><input className="input" type="password" name="senha" minLength={6} required /></Campo>
        <Campo label="Permissão"><select className="input" name="papel" defaultValue="leitor"><option value="leitor">Só ver</option><option value="admin">Pode editar</option></select></Campo>
      </div>
    </FormAcao>
  );
}
