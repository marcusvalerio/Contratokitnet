"use client";
import { useState } from "react";
import { FormAcao, Campo } from "./FormAcao";
import { salvarKitnet } from "@/app/(app)/actions";

export function FormKitnet({ k }: { k?: { id: number; nome: string; descricao: string | null; valor_sugerido: string | null } }) {
  const [aberto, setAberto] = useState(false);
  if (!aberto) return <button className={k ? "text-sm font-semibold text-tinta underline decoration-coral decoration-2 underline-offset-4" : "btn-primary"} onClick={() => setAberto(true)}>{k ? "Editar" : "+ Nova kitnet"}</button>;
  return (
    <div className={k ? "mt-3 w-full" : "card"}>
      <FormAcao action={salvarKitnet} limpar={!k} aoConcluir={() => setAberto(false)}>
        {k && <input type="hidden" name="id" value={k.id} />}
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo label="Nome *"><input className="input" name="nome" defaultValue={k?.nome} placeholder="Kitnet 01" required /></Campo>
          <Campo label="Aluguel sugerido (R$)"><input className="input" name="valor_sugerido" inputMode="decimal" defaultValue={k?.valor_sugerido ? Number(k.valor_sugerido).toFixed(2).replace(".", ",") : ""} /></Campo>
          <Campo label="Descrição"><input className="input" name="descricao" defaultValue={k?.descricao ?? ""} placeholder="Térreo, com quintal…" /></Campo>
        </div>
      </FormAcao>
    </div>
  );
}
