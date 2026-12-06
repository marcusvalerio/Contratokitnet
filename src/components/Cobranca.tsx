import Link from "next/link";
import { brl, dataBR, competenciaBR, hojeISO } from "@/lib/format";
import { situacao, mensagemCobranca, linkWhatsApp, calcularEncargos, type CobrancaView, type Config, type Situacao } from "@/lib/dados";
import { BotaoWhats, BotaoAcao } from "./Botoes";
import { BotaoPagamento } from "./Pagamento";
import { BotaoRecibo } from "./AcoesContrato";
import { marcarLembrete, desfazerPagamento } from "@/app/(app)/actions";

const ESTILO: Record<Situacao, [string, string]> = {
  atrasado: ["bg-red-100 text-red-800", "Atrasado"],
  hoje: ["bg-amber-100 text-amber-800", "Vence hoje"],
  breve: ["bg-yellow-50 text-yellow-800", "Vence em breve"],
  aberto: ["bg-black/5 text-black/60", "Em aberto"],
  pago: ["bg-verde-100 text-verde-700", "Pago"],
  cancelado: ["bg-black/5 text-black/40", "Cancelado"],
};

export function SituacaoBadge({ s, dias }: { s: Situacao; dias?: number }) {
  const [cls, txt] = ESTILO[s];
  const extra = s === "atrasado" && dias != null ? ` · ${-dias}d` : s === "breve" && dias != null ? ` · ${dias}d` : "";
  return <span className={`badge ${cls}`}>{txt}{extra}</span>;
}

export function CartaoCobranca({ b, cfg, admin }: { b: CobrancaView; cfg: Config; admin: boolean }) {
  const s = situacao(b, cfg.dias_aviso);
  const enc = calcularEncargos(Number(b.valor), b.dias, cfg);
  return (
    <div className="flex flex-col gap-3 border-b border-black/5 py-3 last:border-0 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/inquilinos/${b.inquilino_id}`} className="font-semibold hover:underline">{b.inquilino}</Link>
          <SituacaoBadge s={s} dias={b.dias} />
        </div>
        <div className="text-sm text-black/55">
          {b.kitnet} · {competenciaBR(b.competencia)} · vence {dataBR(b.vencimento)}
          {b.status === "pago" && <> · pago {dataBR(b.pago_em)} ({b.forma_pagamento})</>}
          {b.ultimo_lembrete_em && b.status !== "pago" && <> · lembrado {dataBR(b.ultimo_lembrete_em)}</>}
        </div>
      </div>
      <div className="text-right">
        <div className="font-bold">{brl(b.status === "pago" ? b.valor_pago ?? b.valor : b.valor)}</div>
        {s === "atrasado" && <div className="text-xs text-red-700">c/ encargos {brl(enc.total)}</div>}
      </div>
      {b.status === "pago" && <BotaoRecibo dados={{ locadora: cfg.locadora_nome, inquilino: b.inquilino, kitnet: b.kitnet, referente: `Aluguel de ${competenciaBR(b.competencia)}`, valor: Number(b.valor_pago ?? b.valor), forma: b.forma_pagamento ?? "—", data: b.pago_em ?? b.vencimento, obs: b.observacao, endereco: cfg.endereco_imovel }} />}
      {admin && b.status !== "cancelado" && (
        <div className="flex gap-2">
          <BotaoWhats compacto href={linkWhatsApp(b.telefone, mensagemCobranca(b, cfg))}
            rotulo={b.status === "pago" ? "Recibo" : s === "atrasado" ? "Cobrar" : "Lembrar"}
            onEnviar={b.status === "pago" ? undefined : marcarLembrete.bind(null, b.id)} />
          {b.status === "pago"
            ? <BotaoAcao acao={desfazerPagamento.bind(null, b.id)} confirmar="Desfazer este pagamento?">Desfazer</BotaoAcao>
            : <BotaoPagamento compacto id={b.id} valor={Number(b.valor)} hoje={hojeISO()} />}
        </div>
      )}
    </div>
  );
}
