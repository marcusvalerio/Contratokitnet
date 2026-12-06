"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { FormAcao, Campo } from "./FormAcao";
import { registrarPagamento } from "@/app/(app)/actions";

export function BotaoPagamento({ id, valor, hoje }: { id: number; valor: number; hoje: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button className="btn-recebi" onClick={() => setAberto(true)}><Check size={18} strokeWidth={3} /> Recebi</button>
      {aberto && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center" onClick={() => setAberto(false)}>
          <div className="w-full rounded-t-[16px] bg-white p-5 shadow-[0_8px_24px_rgba(22,23,27,.12)] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-[10px]" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 titulo-secao">Registrar pagamento</h3>
            <FormAcao action={registrarPagamento} botao="Confirmar recebimento" aoConcluir={() => setTimeout(() => setAberto(false), 600)}>
              <input type="hidden" name="id" value={id} />
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Valor recebido"><input className="input" name="valor_pago" inputMode="decimal" defaultValue={valor.toFixed(2).replace(".", ",")} /></Campo>
                <Campo label="Data"><input className="input" type="date" name="pago_em" defaultValue={hoje} required /></Campo>
              </div>
              <Campo label="Forma">
                <select className="input" name="forma_pagamento" defaultValue="Pix">
                  {["Pix", "Dinheiro", "Transferência", "Depósito", "Cartão"].map((f) => <option key={f}>{f}</option>)}
                </select>
              </Campo>
              <Campo label="Observação"><input className="input" name="observacao" placeholder="Opcional" /></Campo>
            </FormAcao>
          </div>
        </div>
      )}
    </>
  );
}
