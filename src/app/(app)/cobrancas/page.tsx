import Link from "next/link";
import { q, HOJE } from "@/lib/db";
import { exigirUsuario } from "@/lib/auth";
import { gerarCobrancas, getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { brl, competenciaBR, hojeISO } from "@/lib/format";
import { CartaoCobranca } from "@/components/Cobranca";

const FILTROS = {
  abertas: ["Em aberto", "b.status='pendente' and b.vencimento <= " + HOJE + " + 31"],
  atrasadas: ["Atrasadas", "b.status='pendente' and b.vencimento < " + HOJE],
  pagas: ["Pagas", "b.status='pago'"],
  todas: ["Todas", "b.status <> 'cancelado'"],
} as const;

export default async function Cobrancas({ searchParams }: { searchParams: Promise<{ f?: string; mes?: string }> }) {
  const u = await exigirUsuario();
  await gerarCobrancas();
  const sp = await searchParams;
  const f = (sp.f && sp.f in FILTROS ? sp.f : "abertas") as keyof typeof FILTROS;
  const mes = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : null;
  const params: unknown[] = [];
  let where = FILTROS[f][1] as string;
  if (mes) { params.push(mes + "-01"); where += ` and b.competencia = $1::date`; }
  const ordem = f === "pagas" ? "b.pago_em desc" : "b.vencimento, i.nome";
  const [cfg, lista] = await Promise.all([getConfig(), q<CobrancaView>(`${SELECT_COBRANCA} where ${where} order by ${ordem} limit 300`, params)]);
  const total = lista.reduce((s, b) => s + Number(b.status === "pago" ? b.valor_pago ?? b.valor : b.valor), 0);
  const meses = Array.from({ length: 12 }, (_, i) => { const d = new Date(hojeISO()); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1 - i); return d.toISOString().slice(0, 7); });
  const link = (p: Record<string, string | null>) => "/cobrancas?" + new URLSearchParams(Object.entries({ f, mes, ...p }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="space-y-4">
      <h1 className="h1">Cobranças</h1>
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(FILTROS).map(([k, [rot]]) => (
          <Link key={k} href={link({ f: k })} className={`badge px-3 py-1.5 text-sm ${k === f ? "bg-verde-600 text-white" : "bg-white ring-1 ring-black/10"}`}>{rot}</Link>
        ))}
        <form className="ml-auto">
          <input type="hidden" name="f" value={f} />
          <select name="mes" defaultValue={mes ?? ""} className="input py-1.5">
            <option value="">Todos os meses</option>
            {meses.map((m) => <option key={m} value={m}>{competenciaBR(m + "-01")}</option>)}
          </select>
          <button className="btn-ghost ml-2 py-1.5">Filtrar</button>
        </form>
      </div>
      <div className="card">
        <div className="mb-2 flex justify-between text-sm text-black/55"><span>{lista.length} cobrança(s)</span><span>Total: <b className="text-black">{brl(total)}</b></span></div>
        {lista.length === 0 ? <p className="py-8 text-center text-black/50">Nada por aqui.</p> :
          lista.map((b) => <CartaoCobranca key={b.id} b={b} cfg={cfg} admin={u.papel === "admin"} />)}
      </div>
    </div>
  );
}
