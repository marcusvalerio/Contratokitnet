import { q, HOJE } from "./db";
import type { EstadoPorta } from "@/components/Porta";

export type PortaMes = { id: number; nome: string; contrato_id: number | null; inquilino: string | null; dias_atraso: number | null;
  mstatus: string | null; mrec: string | null; mvenc: string | null; convite: string | null; convite_id: number | null; estado: EstadoPorta; detalhe: string };

/** Estado de cada kitnet no mês: atraso vence tudo, depois parcial, paga, a vencer; sem contrato, convite ou vaga. */
export async function portasDoMes(): Promise<PortaMes[]> {
  const r = await q<Omit<PortaMes, "estado" | "detalhe">>(`
    select k.id, k.nome, c.id contrato_id, i.nome inquilino,
      (select max(${HOJE} - b.vencimento) from cobrancas b where b.contrato_id=c.id and b.status='pendente' and b.vencimento < ${HOJE})::int dias_atraso,
      m.status mstatus, m.valor_recebido mrec, m.vencimento::text mvenc, v.status convite, v.id convite_id
    from kitnets k
    left join contratos c on c.kitnet_id=k.id and c.status='ativo'
    left join inquilinos i on i.id=c.inquilino_id
    left join cobrancas m on m.contrato_id=c.id and m.competencia=date_trunc('month', ${HOJE}) and m.status<>'cancelado'
    left join lateral (select id, status from convites v where v.kitnet_id=k.id and (v.status='recebido' or (v.status='aberto' and v.expira_em > now())) order by v.criado_em desc limit 1) v on c.id is null
    where k.ativa order by k.nome`);
  return r.map((p) => {
    let estado: EstadoPorta, detalhe: string;
    if (!p.contrato_id) { estado = p.convite ? "convite" : "vaga"; detalhe = p.convite === "recebido" ? "Conferir" : p.convite ? "Enviado" : "Vaga"; }
    else if (p.dias_atraso) { estado = "atrasada"; detalhe = `${p.dias_atraso}d`; }
    else if (p.mstatus === "pago") { estado = "paga"; detalhe = "Paga"; }
    else if (Number(p.mrec) > 0) { estado = "parcial"; detalhe = "Parcial"; }
    else { estado = "vence"; detalhe = p.mvenc ? `dia ${Number(p.mvenc.slice(8))}` : "A vencer"; }
    return { ...p, estado, detalhe };
  });
}
