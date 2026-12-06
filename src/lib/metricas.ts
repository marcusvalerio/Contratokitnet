import { q, HOJE } from "./db";
import { mesCurto } from "./format";

/** Previsto x recebido por mês, últimos N meses (inclui o atual). */
export async function receitaMensal(meses = 12) {
  const r = await q<{ mes: string; previsto: string; recebido: string }>(`
    with m as (select generate_series(date_trunc('month', ${HOJE}) - ($1::int - 1) * interval '1 month', date_trunc('month', ${HOJE}), interval '1 month')::date mes)
    select m.mes::text,
      coalesce((select sum(valor) from cobrancas where competencia = m.mes and status <> 'cancelado'),0) previsto,
      coalesce((select sum(coalesce(valor_pago, valor)) from cobrancas where status='pago' and date_trunc('month', pago_em) = m.mes),0) recebido
    from m order by m.mes`, [meses]);
  return r.map((x) => ({ mes: mesCurto(x.mes), previsto: Number(x.previsto), recebido: Number(x.recebido) }));
}

export async function resumoMes() {
  const [r] = await q<Record<string, string>>(`
    select
      coalesce((select sum(valor) from cobrancas where competencia = date_trunc('month', ${HOJE}) and status <> 'cancelado'),0) previsto,
      coalesce((select sum(coalesce(valor_pago,valor)) from cobrancas where status='pago' and date_trunc('month', pago_em) = date_trunc('month', ${HOJE})),0) recebido,
      coalesce((select sum(valor) from cobrancas where competencia = date_trunc('month', ${HOJE}) and status='pendente'),0) a_receber,
      coalesce((select sum(valor) from cobrancas where status='pendente' and vencimento < ${HOJE}),0) em_atraso,
      (select count(distinct contrato_id) from cobrancas where status='pendente' and vencimento < ${HOJE}) inadimplentes,
      (select count(*) from kitnets where ativa) kitnets,
      (select count(*) from contratos where status='ativo') ocupadas,
      (select count(*) from cobrancas where competencia = date_trunc('month', ${HOJE}) and status='pago') pagos_mes,
      (select count(*) from cobrancas where competencia = date_trunc('month', ${HOJE}) and status<>'cancelado') total_mes`);
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)])) as Record<string, number>;
}
