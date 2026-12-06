"use client";
import { FormAcao, Campo } from "./FormAcao";
import { encerrarContrato, reajustarContrato } from "@/app/(app)/actions";

export function FormReajuste({ id, valor, dia }: { id: number; valor: number; dia: number }) {
  return (
    <FormAcao action={reajustarContrato} botao="Salvar reajuste">
      <input type="hidden" name="id" value={id} />
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Novo valor (R$)"><input className="input" name="valor_aluguel" inputMode="decimal" defaultValue={valor.toFixed(2).replace(".", ",")} /></Campo>
        <Campo label="Dia do vencimento"><input className="input" name="dia_vencimento" type="number" min={1} max={31} defaultValue={dia} /></Campo>
      </div>
      <p className="text-xs text-black/50">Vale para as cobranças em aberto a partir de hoje.</p>
    </FormAcao>
  );
}

export function FormEncerrar({ id, hoje }: { id: number; hoje: string }) {
  return (
    <FormAcao action={encerrarContrato} botao="Encerrar contrato">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo label="Data de saída *"><input className="input" type="date" name="data_saida" defaultValue={hoje} required /></Campo>
        <Campo label="Motivo">
          <select className="input" name="motivo_saida" defaultValue="Mudou-se">
            {["Mudou-se", "Fim do contrato", "Inadimplência", "Despejo", "Outro"].map((m) => <option key={m}>{m}</option>)}
          </select>
        </Campo>
      </div>
      <p className="text-xs text-black/50">Cobranças com vencimento depois da saída são canceladas; a kitnet fica livre.</p>
    </FormAcao>
  );
}
