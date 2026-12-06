import { q, escopo, HOJE } from "./db";

/** Saúde de uso por empresa para a Central. Só contagens e datas: nenhum dado de inquilino sai daqui. */
export type Uso = { empresa_id: number; ultimo_acesso: string | null; ultima_acao: string | null; acoes7: number; acoes30: number; baixas30: number;
  cobrancas: number; pagas: number; atrasadas: number; kitnets: number; ocupadas: number; convites: number; dias_baixa: number | null };

export async function usoDaEmpresa(id: number): Promise<Uso> {
  const [r] = await escopo.run(id, () => q<Omit<Uso, "empresa_id">>(`select
    (select max(criado_em)::text from eventos where tipo='acesso') ultimo_acesso,
    (select max(criado_em)::text from eventos where tipo<>'acesso') ultima_acao,
    (select count(*)::int from eventos where tipo<>'acesso' and criado_em > now() - interval '7 days') acoes7,
    (select count(*)::int from eventos where tipo<>'acesso' and criado_em > now() - interval '30 days') acoes30,
    (select count(*)::int from eventos where tipo='baixa' and criado_em > now() - interval '30 days') baixas30,
    (select count(*)::int from cobrancas where competencia=date_trunc('month', ${HOJE}) and status<>'cancelado') cobrancas,
    (select count(*)::int from cobrancas where competencia=date_trunc('month', ${HOJE}) and status='pago') pagas,
    (select count(*)::int from cobrancas where status='pendente' and vencimento < ${HOJE}) atrasadas,
    (select count(*)::int from kitnets where ativa) kitnets,
    (select count(*)::int from contratos where status='ativo') ocupadas,
    (select count(*)::int from convites where criado_em > now() - interval '30 days') convites,
    (select round(avg(p.criado_em::date - p.pago_em))::int from pagamentos p where p.estornado_em is null and p.criado_em > now() - interval '60 days' and p.usuario_id is not null) dias_baixa`));
  return { empresa_id: id, ...r };
}

export function saude(u: Uso): { nivel: "ativa" | "esfriando" | "parada" | "nova"; texto: string } {
  if (!u.ultimo_acesso && !u.ultima_acao) return { nivel: "nova", texto: "Ainda não entrou" };
  const ref = new Date(u.ultima_acao ?? u.ultimo_acesso!).getTime();
  const dias = Math.floor((Date.now() - ref) / 86_400_000);
  if (dias <= 7) return { nivel: "ativa", texto: dias === 0 ? "Usou hoje" : `Usou há ${dias} dia(s)` };
  if (dias <= 20) return { nivel: "esfriando", texto: `Sem usar há ${dias} dias` };
  return { nivel: "parada", texto: `Parada há ${dias} dias` };
}
