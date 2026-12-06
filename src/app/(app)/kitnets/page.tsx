import Link from "next/link";
import { q } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { brl, dataBR } from "@/lib/format";
import { FormKitnet } from "@/components/FormKitnet";
import { BotaoAcao } from "@/components/Botoes";
import { excluirKitnet } from "../actions";

type K = { id: number; nome: string; descricao: string | null; valor_sugerido: string | null; ativa: boolean; contrato_id: number | null; inquilino: string | null; valor: string | null; desde: string | null; ultima_saida: string | null };

export default async function Kitnets() {
  const u = await exigirUsuario();
  const lista = await q<K>(`select k.*, c.id contrato_id, i.nome inquilino, c.valor_aluguel valor, c.data_inicio::text desde,
      (select max(data_saida)::text from contratos x where x.kitnet_id=k.id) ultima_saida
    from kitnets k left join contratos c on c.kitnet_id=k.id and c.status='ativo' left join inquilinos i on i.id=c.inquilino_id
    where k.ativa order by k.nome`);
  const livres = lista.filter((k) => !k.contrato_id).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="h1">Kitnets</h1><p className="text-sm text-black/55">{lista.length - livres} ocupadas · {livres} livres</p></div>
        {u.papel === "admin" && <FormKitnet />}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((k) => (
          <div key={k.id} className={`card border-l-4 ${k.contrato_id ? "border-verde-500" : "border-amber-400"}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-lg font-bold">{k.nome}</div>
                {k.descricao && <div className="text-sm text-black/55">{k.descricao}</div>}
              </div>
              <span className={`badge ${k.contrato_id ? "bg-verde-100 text-verde-700" : "bg-amber-100 text-amber-800"}`}>{k.contrato_id ? "Ocupada" : "Livre"}</span>
            </div>
            <div className="mt-3 text-sm">
              {k.contrato_id ? (
                <Link href={`/contratos/${k.contrato_id}`} className="block hover:underline"><b>{k.inquilino}</b> · {brl(k.valor)} · desde {dataBR(k.desde)}</Link>
              ) : (
                <span className="text-black/55">{k.ultima_saida ? `Vaga desde ${dataBR(k.ultima_saida)}` : "Nunca alugada"}{k.valor_sugerido && ` · sugerido ${brl(k.valor_sugerido)}`}</span>
              )}
            </div>
            {u.papel === "admin" && (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <FormKitnet k={k} />
                {!k.contrato_id && <Link href="/contratos/novo" className="text-sm font-semibold text-verde-600">Alugar</Link>}
                {!k.contrato_id && <BotaoAcao className="text-sm font-semibold text-red-700" acao={excluirKitnet.bind(null, k.id)} confirmar={`Remover ${k.nome}?`}>Remover</BotaoAcao>}
              </div>
            )}
          </div>
        ))}
        {lista.length === 0 && <div className="card text-black/55">Cadastre suas kitnets para começar.</div>}
      </div>
    </div>
  );
}
