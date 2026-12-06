import Link from "next/link";
import { AlertTriangle, Clock, Check, Circle, X, Minus } from "lucide-react";
import { brl, dataBR, competenciaBR } from "@/lib/format";
import { situacao, mensagemCobranca, linkWhatsApp, calcularEncargos, type CobrancaView, type Config, type Situacao } from "@/lib/dados";
import { BotaoWhats, BotaoAcao } from "./Botoes";
import { BotaoRecebi } from "./FolhaBaixa";
import { BotaoRecibo } from "./AcoesContrato";
import { marcarLembrete, confirmarEnvio, desfazerPagamento } from "@/app/(app)/actions";

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/** Chip de status: sempre ícone + texto, nunca só cor. */
export function SituacaoBadge({ s, dias, pagoEm, parcial }: { s: Situacao; dias?: number; pagoEm?: string | null; parcial?: boolean }) {
  const d = Math.abs(dias ?? 0);
  if (parcial && s !== "pago") return <span className="badge bg-pago-bg text-pago"><Minus size={13} strokeWidth={3} />Parcial{s === "atrasado" ? ` · atrasada ${d}d` : ""}</span>;
  const m: Record<Situacao, [string, React.ReactNode, string]> = {
    atrasado: ["bg-atraso-bg text-atraso", <AlertTriangle key="i" size={13} strokeWidth={2.4} />, `Atrasada há ${plural(d, "dia", "dias")}`],
    hoje: ["bg-aco-claro text-tinta", <Clock key="i" size={13} strokeWidth={2.5} />, "Vence hoje"],
    breve: ["bg-aco-claro text-tinta", <Clock key="i" size={13} strokeWidth={2.5} />, `Vence em ${plural(d, "dia", "dias")}`],
    aberto: ["bg-linha text-tinta", <Circle key="i" size={11} strokeWidth={2.5} />, "Em aberto"],
    pago: ["bg-pago-bg text-pago", <Check key="i" size={13} strokeWidth={3} />, pagoEm ? `Paga ${dataBR(pagoEm).slice(0, 5)}` : "Paga"],
    cancelado: ["bg-linha text-tinta2", <X key="i" size={13} />, "Cancelada"],
  };
  const [cls, icone, txt] = m[s];
  return <span className={`badge ${cls}`}>{icone}{txt}</span>;
}

/** Linha de pendência: quem, quanto falta e a próxima ação. */
export function CartaoCobranca({ b, cfg, admin, compacto }: { b: CobrancaView; cfg: Config; admin: boolean; compacto?: boolean }) {
  const s = situacao(b, cfg.dias_aviso);
  const enc = calcularEncargos(Number(b.valor), b.dias, cfg);
  const recebido = Number(b.valor_recebido ?? 0);
  const parcial = b.status === "pendente" && recebido > 0;
  const urgente = s === "atrasado" || s === "hoje" || s === "breve";
  const total = s === "atrasado" ? enc.total : Number(b.valor);
  const saldo = Math.max(0, total - recebido);
  const valor = b.status === "pago" ? Number(b.valor_pago ?? b.valor) : saldo;
  return (
    <div data-linha className={`grid grid-cols-1 items-center gap-x-4 gap-y-2 rounded-[12px] border-b border-linha py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto] ${compacto ? "" : "lg:grid-cols-[minmax(0,1fr)_auto_auto]"}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="mono rounded-[6px] bg-cal px-1.5 text-[13px]">{b.kitnet.match(/\d+/)?.[0]?.padStart(2, "0") ?? b.kitnet}</span>
          <Link href={`/inquilinos/${b.inquilino_id}`} className="font-medium hover:underline">{b.inquilino}</Link>
          <SituacaoBadge s={s} dias={b.dias} pagoEm={b.pago_em} parcial={parcial} />
        </div>
        <div className="mt-0.5 text-meta text-tinta2">
          {competenciaBR(b.competencia)} · vence {dataBR(b.vencimento)}
          {b.nome_pix && b.status !== "pago" && <> · Pix de <b className="font-medium text-tinta">{b.nome_pix}</b></>}
          {b.ultimo_lembrete_em && b.status !== "pago" && <> · cobrada {dataBR(b.ultimo_lembrete_em)}</>}
        </div>
      </div>
      <div className="sm:text-right">
        <div className="mono text-[18px] font-medium tracking-[-.03em]">{brl(valor)}</div>
        {parcial && <div className="text-meta text-tinta2">recebeu {brl(recebido)} de {brl(total)}</div>}
        {!parcial && s === "atrasado" && enc.total > Number(b.valor) && <div className="text-meta text-tinta2">aluguel {brl(b.valor)} + multa e juros</div>}
      </div>
      {(admin || b.status === "pago") && b.status !== "cancelado" && (
        <div className={compacto ? "grid grid-cols-2 gap-2 sm:col-span-2 [&>*]:min-w-0 [&>*:last-child]:col-span-2" : "flex flex-wrap gap-2 sm:col-span-2 [&>*]:flex-1 lg:col-span-1 lg:[&>*]:flex-none"}>
          {b.status === "pago" ? (
            <>
              <BotaoRecibo dados={{ locadora: cfg.locadora_nome, inquilino: b.inquilino, kitnet: b.kitnet, referente: `Aluguel de ${competenciaBR(b.competencia)}`, valor: Number(b.valor_pago ?? b.valor), forma: b.forma_pagamento ?? "—", data: b.pago_em ?? b.vencimento, obs: b.observacao, endereco: cfg.endereco_imovel }} />
              {admin && <BotaoWhats href={linkWhatsApp(b.telefone, mensagemCobranca(b, cfg, "recibo"))} rotulo="Recibo" rotuloLongo="no WhatsApp" />}
              {admin && <BotaoAcao className="btn-ghost !flex-none" acao={desfazerPagamento.bind(null, b.id)} ok="Baixa desfeita">Desfazer</BotaoAcao>}
            </>
          ) : (
            <>
              {urgente && <BotaoWhats href={linkWhatsApp(b.telefone, mensagemCobranca(b, cfg))} rotulo={s === "atrasado" ? "Cobrar" : "Lembrar"} rotuloLongo="no WhatsApp" onEnviar={marcarLembrete.bind(null, b.id)} onConfirmar={confirmarEnvio.bind(null, b.id)} />}
              <BotaoRecebi c={{ id: b.id, inquilino: b.inquilino.split(" ")[0], kitnet: b.kitnet, saldo, nomePix: b.nome_pix }} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
