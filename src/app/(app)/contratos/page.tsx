import Link from "next/link";
import { q } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { brl, dataBR } from "@/lib/format";
import { Plus } from "lucide-react";

type L = { id: number; inquilino: string; kitnet: string; valor_aluguel: string; dia_vencimento: number; data_inicio: string; data_saida: string | null; status: string; autentique_status: string | null };

export default async function Contratos({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const u = await exigirUsuario();
  const { ver = "ativo" } = await searchParams;
  const lista = await q<L>(`select c.id, i.nome inquilino, k.nome kitnet, c.valor_aluguel, c.dia_vencimento, c.data_inicio::text, c.data_saida::text, c.status, c.autentique_status
    from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets k on k.id=c.kitnet_id
    where ($1='todos' or c.status=$1) order by c.status, k.nome`, [ver]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="h1">Contratos</h1>
        {u.papel === "admin" && <Link href="/contratos/novo" className="btn-primary"><Plus size={18} /> Novo</Link>}
      </div>
      <div className="flex gap-2">
        {[["ativo", "Ativos"], ["encerrado", "Encerrados"], ["todos", "Todos"]].map(([k, r]) => (
          <Link key={k} href={`/contratos?ver=${k}`} className={`badge px-3 py-1.5 text-sm ${k === ver ? "bg-verde-600 text-white" : "bg-white ring-1 ring-black/10"}`}>{r}</Link>
        ))}
      </div>
      <div className="card p-0">
        {lista.length === 0 && <p className="p-8 text-center text-black/50">Nenhum contrato.</p>}
        {lista.map((c) => (
          <Link key={c.id} href={`/contratos/${c.id}`} className="flex items-center gap-3 border-b border-black/5 px-4 py-3 last:border-0 hover:bg-verde-50/50">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{c.kitnet} · {c.inquilino}</div>
              <div className="text-sm text-black/55">Desde {dataBR(c.data_inicio)}{c.data_saida && ` até ${dataBR(c.data_saida)}`} · vence dia {c.dia_vencimento}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold">{brl(c.valor_aluguel)}</div>
              {c.autentique_status && <span className={`badge ${c.autentique_status === "assinado" ? "bg-verde-100 text-verde-700" : "bg-amber-100 text-amber-800"}`}>{c.autentique_status}</span>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
