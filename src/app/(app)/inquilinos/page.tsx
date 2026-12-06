import Link from "next/link";
import { q, HOJE } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { brl } from "@/lib/format";
import { Plus, Search } from "lucide-react";

type Linha = { id: number; nome: string; telefone: string; kitnet: string | null; valor: string | null; atrasos: number; status: string };

export default async function Inquilinos({ searchParams }: { searchParams: Promise<{ busca?: string; ver?: string }> }) {
  const u = await exigirUsuario();
  const { busca = "", ver = "ativos" } = await searchParams;
  const lista = await q<Linha>(`
    select i.id, i.nome, i.telefone, k.nome kitnet, c.valor_aluguel valor,
      (select count(*)::int from cobrancas b join contratos c2 on c2.id=b.contrato_id where c2.inquilino_id=i.id and b.status='pendente' and b.vencimento < ${HOJE}) atrasos,
      case when c.id is not null then 'ativo' else 'inativo' end status
    from inquilinos i
    left join contratos c on c.inquilino_id=i.id and c.status='ativo'
    left join kitnets k on k.id=c.kitnet_id
    where ($1 = '' or i.nome ilike '%'||$1||'%' or i.cpf ilike '%'||$1||'%' or i.telefone ilike '%'||$1||'%')
      and ($2 = 'todos' or ($2 = 'ativos') = (c.id is not null))
    order by i.nome`, [busca, ver]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="titulo-tela">Inquilinos</h1>
        {podeEditar(u) && <Link href="/inquilinos/novo" className="btn-primary"><Plus size={18} /> Novo</Link>}
      </div>
      <form className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3.5 text-tinta2" />
          <input className="input pl-9" name="busca" defaultValue={busca} placeholder="Buscar por nome, CPF ou telefone" />
        </div>
        <select name="ver" defaultValue={ver} className="input w-auto">
          <option value="ativos">Morando</option><option value="inativos">Ex-inquilinos</option><option value="todos">Todos</option>
        </select>
        <button className="btn-ghost">Ir</button>
      </form>
      <div className="card p-0">
        {lista.length === 0 && <p className="p-8 text-center text-tinta2">Nenhum inquilino encontrado.</p>}
        {lista.map((i) => (
          <Link key={i.id} href={`/inquilinos/${i.id}`} className="flex items-center gap-3 border-b border-linha px-4 py-3 last:border-0 hover:bg-raso/50">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[8px] bg-aco-claro mono text-tinta underline decoration-coral decoration-2 underline-offset-4">{i.nome[0]}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{i.nome}</div>
              <div className="text-sm text-tinta2">{i.kitnet ?? "Sem contrato ativo"} · {i.telefone}</div>
            </div>
            <div className="text-right text-sm">
              {i.valor && <div className="font-semibold">{brl(i.valor)}</div>}
              {i.atrasos > 0 && <span className="badge bg-atraso-bg text-atraso">{i.atrasos} em atraso</span>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
