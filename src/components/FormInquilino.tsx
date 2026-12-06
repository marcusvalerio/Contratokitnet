"use client";
import { FormAcao, Campo } from "./FormAcao";
import { salvarInquilino } from "@/app/(app)/actions";
import { mascCPF, mascTel } from "@/lib/format";

type I = { id?: number; nome?: string; cpf?: string | null; rg?: string | null; telefone?: string; email?: string | null; contato_parente?: string | null; endereco_anterior?: string | null; observacoes?: string | null; nome_pix?: string | null };
const m = (f: (v: string) => string) => (e: React.FormEvent<HTMLInputElement>) => { e.currentTarget.value = f(e.currentTarget.value); };

export function FormInquilino({ i = {} }: { i?: I }) {
  return (
    <FormAcao action={salvarInquilino} botao={i.id ? "Salvar alterações" : "Cadastrar inquilino"} className="card space-y-4">
      {i.id && <input type="hidden" name="id" value={i.id} />}
      <Campo label="Nome completo *"><input className="input" name="nome" defaultValue={i.nome} required /></Campo>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo label="CPF"><input className="input" name="cpf" inputMode="numeric" defaultValue={i.cpf ?? ""} onInput={m(mascCPF)} placeholder="000.000.000-00" /></Campo>
        <Campo label="RG"><input className="input" name="rg" defaultValue={i.rg ?? ""} /></Campo>
        <Campo label="WhatsApp *"><input className="input" name="telefone" inputMode="tel" defaultValue={i.telefone} onInput={m(mascTel)} placeholder="(21) 90000-0000" required /></Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="E-mail (para assinatura digital)"><input className="input" type="email" name="email" defaultValue={i.email ?? ""} /></Campo>
        <Campo label="Contato de parente"><input className="input" name="contato_parente" defaultValue={i.contato_parente ?? ""} placeholder="Nome e telefone" /></Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Endereço anterior"><input className="input" name="endereco_anterior" defaultValue={i.endereco_anterior ?? ""} /></Campo>
        <Campo label="Nome que aparece no Pix"><input className="input" name="nome_pix" defaultValue={i.nome_pix ?? ""} placeholder="Se quem paga é outra pessoa" /></Campo>
      </div>
      <Campo label="Observações"><textarea className="input min-h-20" name="observacoes" defaultValue={i.observacoes ?? ""} /></Campo>
    </FormAcao>
  );
}
