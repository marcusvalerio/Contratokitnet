"use client";
import { useState } from "react";
import { FormAcao, Campo } from "./FormAcao";
import { criarContrato } from "@/app/(app)/actions";

type Opt = { id: number; nome: string; valor_sugerido?: string | null };
export function FormContrato({ inquilinos, kitnets, inquilinoId, kitnetId, hoje, cidade }: { inquilinos: Opt[]; kitnets: Opt[]; inquilinoId?: number; kitnetId?: number; hoje: string; cidade: string }) {
  const sug = kitnets.find((x) => x.id === kitnetId)?.valor_sugerido;
  const [valor, setValor] = useState(sug ? Number(sug).toFixed(2).replace(".", ",") : "");
  const [taxa, setTaxa] = useState("pago");
  const [antigo, setAntigo] = useState(false);
  return (
    <FormAcao action={criarContrato} botao="Criar contrato" className="space-y-5">
      <section className="card space-y-4">
        <h2 className="titulo-secao">Quem e onde</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Inquilino *">
            <select className="input" name="inquilino_id" defaultValue={inquilinoId ?? ""} required>
              <option value="" disabled>Selecione…</option>
              {inquilinos.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </Campo>
          <Campo label="Kitnet (livres) *">
            <select className="input" name="kitnet_id" defaultValue={kitnetId ?? ""} required
              onChange={(e) => { const k = kitnets.find((x) => x.id === Number(e.target.value)); if (k?.valor_sugerido && !valor) setValor(Number(k.valor_sugerido).toFixed(2).replace(".", ",")); }}>
              <option value="" disabled>{kitnets.length ? "Selecione…" : "Nenhuma kitnet livre"}</option>
              {kitnets.map((k) => <option key={k.id} value={k.id}>{k.nome}</option>)}
            </select>
          </Campo>
        </div>
      </section>
      <section className="card space-y-4">
        <h2 className="titulo-secao">Valores e datas</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Campo label="Aluguel (R$) *"><input className="input" name="valor_aluguel" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="800,00" required /></Campo>
          <Campo label="Dia do vencimento *"><input className="input" name="dia_vencimento" type="number" min={1} max={31} defaultValue={10} required /></Campo>
          <Campo label="Início *"><input className="input" name="data_inicio" type="date" defaultValue={hoje} required /></Campo>
          <Campo label="Prazo mínimo (meses)"><input className="input" name="prazo_meses" type="number" min={1} defaultValue={6} /></Campo>
        </div>
        <Campo label="Local de assinatura"><input className="input" name="local_assinatura" defaultValue={cidade} /></Campo>
      </section>
      <section className="card space-y-4">
        <h2 className="titulo-secao">Taxa fiança</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Valor da taxa (R$)"><input className="input" name="taxa_fianca" inputMode="decimal" placeholder="0,00" /></Campo>
          <Campo label="Situação">
            <select className="input" name="taxa_situacao" value={taxa} onChange={(e) => setTaxa(e.target.value)}>
              <option value="pago">Paga na assinatura</option>
              <option value="primeiro_aluguel">Junto com o 1º aluguel</option>
              <option value="data_acordada">Em data combinada</option>
            </select>
          </Campo>
          {taxa === "data_acordada" && <Campo label="Data combinada"><input className="input" type="date" name="taxa_data" required /></Campo>}
        </div>
      </section>
      <section className="card space-y-3">
        <label className="flex items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5 accent-tinta" checked={antigo} onChange={(e) => setAntigo(e.target.checked)} />
          É um contrato antigo (o inquilino já mora lá)
        </label>
        {antigo && (
          <Campo label="Começar a controlar cobranças a partir de">
            <input className="input" type="date" name="cobrar_desde" defaultValue={hoje.slice(0, 8) + "01"} />
            <p className="mt-1 text-xs text-tinta2">Meses anteriores a essa data não aparecem como pendentes.</p>
          </Campo>
        )}
      </section>
    </FormAcao>
  );
}
