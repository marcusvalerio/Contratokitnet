import { q, one, HOJE } from "./db";
import { brl, dataBR, competenciaBR, soDigitos, diasEntre, hojeISO } from "./format";

export type Config = {
  locadora_nome: string; locadora_cpf: string; locadora_telefone: string; endereco_imovel: string;
  cidade_assinatura: string; chave_pix: string | null; multa_percent: string; juros_dia_percent: string;
  dias_aviso: number; msg_lembrete: string; msg_atraso: string; msg_recibo: string;
};
export async function getConfig(): Promise<Config> {
  const c = await one<Config>("select * from configuracoes limit 1");
  if (c) return c;
  // empresa sem configuração ainda: cria com os valores padrão
  await q("insert into configuracoes default values on conflict (empresa_id) do nothing");
  return (await one<Config>("select * from configuracoes limit 1"))!;
}

/**
 * Cria as cobranças mensais que faltam para todos os contratos ativos,
 * do mês de início (ou "cobrar_desde") até o mês seguinte ao atual.
 * Idempotente: pode rodar a cada carregamento de página.
 */
export async function gerarCobrancas() {
  await q(`
    insert into cobrancas (contrato_id, competencia, vencimento, valor)
    select id, comp, venc, valor_aluguel from (
      select c.id, c.valor_aluguel, c.data_inicio, c.cobrar_desde, c.data_saida, m::date as comp,
        (m + (least(c.dia_vencimento, extract(day from (m + interval '1 month - 1 day'))::int) - 1) * interval '1 day')::date as venc
      from contratos c,
        generate_series(date_trunc('month', coalesce(c.cobrar_desde, c.data_inicio)),
                        date_trunc('month', ${HOJE} + interval '1 month'), interval '1 month') m
      where c.status = 'ativo'
    ) x
    where venc >= coalesce(cobrar_desde, data_inicio)
      and (data_saida is null or venc <= data_saida)
    on conflict (contrato_id, competencia) do nothing`);
}

export type CobrancaView = {
  id: number; contrato_id: number; competencia: string; vencimento: string; valor: string; status: string;
  pago_em: string | null; valor_pago: string | null; valor_recebido: string; nome_pix: string | null; forma_pagamento: string | null; observacao: string | null;
  ultimo_lembrete_em: string | null; inquilino_id: number; inquilino: string; telefone: string; kitnet: string;
  dias: number; // dias até o vencimento (negativo = atrasado)
};

export const SELECT_COBRANCA = `
  select b.id, b.contrato_id, b.competencia::text, b.vencimento::text, b.valor, b.status, b.pago_em::text,
    b.valor_pago, b.valor_recebido, b.forma_pagamento, b.observacao, b.ultimo_lembrete_em::text, i.nome_pix,
    i.id as inquilino_id, i.nome as inquilino, i.telefone, k.nome as kitnet,
    (b.vencimento - ${HOJE})::int as dias
  from cobrancas b join contratos c on c.id = b.contrato_id
  join inquilinos i on i.id = c.inquilino_id join kitnets k on k.id = c.kitnet_id`;

export type Situacao = "pago" | "atrasado" | "hoje" | "breve" | "aberto" | "cancelado";
export function situacao(b: Pick<CobrancaView, "status" | "dias">, diasAviso = 3): Situacao {
  if (b.status === "pago") return "pago";
  if (b.status === "cancelado") return "cancelado";
  if (b.dias < 0) return "atrasado";
  if (b.dias === 0) return "hoje";
  if (b.dias <= diasAviso) return "breve";
  return "aberto";
}

export function calcularEncargos(valor: number, dias: number, cfg: Config) {
  if (dias >= 0) return { multa: 0, juros: 0, total: valor };
  const multa = valor * Number(cfg.multa_percent) / 100;
  const juros = valor * Number(cfg.juros_dia_percent) / 100 * -dias;
  return { multa, juros, total: valor + multa + juros };
}

function preencher(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}

export function mensagemCobranca(b: CobrancaView, cfg: Config, tipo?: "lembrete" | "atraso" | "recibo") {
  const t = tipo ?? (b.status === "pago" ? "recibo" : b.dias < 0 ? "atraso" : "lembrete");
  const primeiroNome = b.inquilino.split(" ")[0];
  const quando = b.dias === 0 ? "hoje" : b.dias === 1 ? "amanhã" : `em ${b.dias} dias`;
  const enc = calcularEncargos(Number(b.valor), b.dias, cfg);
  const vars = {
    nome: primeiroNome, kitnet: b.kitnet,
    valor: t === "atraso" && enc.total > Number(b.valor) ? `${brl(b.valor)} (com multa e juros: ${brl(enc.total)})` : brl(t === "recibo" ? b.valor_pago ?? b.valor : b.valor),
    vencimento: dataBR(b.vencimento), quando, dias: String(Math.abs(b.dias)),
    competencia: competenciaBR(b.competencia),
    pix: cfg.chave_pix ? ` Chave Pix: ${cfg.chave_pix}.` : "",
  };
  const tpl = t === "recibo" ? cfg.msg_recibo : t === "atraso" ? cfg.msg_atraso : cfg.msg_lembrete;
  return preencher(tpl, vars);
}

export function linkWhatsApp(telefone: string, texto: string) {
  let n = soDigitos(telefone);
  if (n.length <= 11) n = "55" + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

export { hojeISO, diasEntre };
