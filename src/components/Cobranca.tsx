import Link from "next/link";
import { AlertTriangle, Clock, Check, Circle, X } from "lucide-react";
import { brl, dataBR, competenciaBR, hojeISO } from "@/lib/format";
import { situacao, mensagemCobranca, linkWhatsApp, calcularEncargos, type CobrancaView, type Config, type Situacao } from "@/lib/dados";
import { BotaoWhats, BotaoAcao } from "./Botoes";
import { BotaoPagamento } from "./Pagamento";
import { BotaoRecibo } from "./AcoesContrato";
import { marcarLembrete, desfazerPagamento } from "@/app/(app)/actions";

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/** Chip de status: sempre ícone + texto, nunca só cor. */
export function SituacaoBadge({ s, dias, pagoEm }: { s: Situacao; dias?: number; pagoEm?: string | null }) {
  const d = Math.abs(dias ?? 0);
  const m: Record<Situacao, [string, React.ReactNode, string]> = {
    atrasado: ["bg-atraso-bg text-atraso", <AlertTriangle key="i" size={13} fill="currentColor" stroke="white" />, `Atrasada há ${plural(d, "dia", "dias")}`],
    hoje: ["bg-alerta-bg text-alerta", <Clock key="i" size={13} strokeWidth={2.5} />, "Vence hoje"],
    breve: ["bg-alerta-bg text-alerta", <Clock key="i" size={13} strokeWidth={2.5} />, `Vence em ${plural(d, "dia", "dias")}`],
    aberto: ["bg-raso text-tinta2 border border-borda", <Circle key="i" size={11} strokeWidth={2.5} />, "Em aberto"],
    pago: ["bg-pago-bg text-pago", <Check key="i" size={13} strokeWidth={3} />, pagoEm ? `Paga ${dataBR(pagoEm).slice(0, 5)}` : "Paga"],
    cancelado: ["bg-raso text-tinta2", <X key="i" size={13} />, "Cancelada"],
  };
  const [cls, icone, txt] = m[s];
  return <span className={`badge chip-entra ${cls}`}>{icone}{txt}</span>;
}

export function CartaoCobranca({ b, cfg, admin }: { b: CobrancaView; cfg: Config; admin: boolean }) {
  const s = situacao(b, cfg.dias_aviso);
  const enc = calcularEncargos(Number(b.valor), b.dias, cfg);
  const urgente = s === "atrasado" || s === "hoje" || s === "breve";
  const valor = b.status === "pago" ? Number(b.valor_pago ?? b.valor) : s === "atrasado" ? enc.total : Number(b.valor);
  return (
    <div className="grid grid-cols-1 items-center gap-x-4 gap-y-2 border-b border-linha py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_auto_auto]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={`/inquilinos/${b.inquilino_id}`} className="font-semibold hover:underline">{b.inquilino}</Link>
          <SituacaoBadge s={s} dias={b.dias} pagoEm={b.pago_em} />
        </div>
        <div className="mt-0.5 text-meta text-tinta2">
          <span className="mono">{b.kitnet}</span> · {competenciaBR(b.competencia)} · vence {dataBR(b.vencimento)}
          {b.ultimo_lembrete_em && b.status !== "pago" && <> · lembrado {dataBR(b.ultimo_lembrete_em)}</>}
        </div>
      </div>
      <div className="sm:text-right">
        <div className="text-[17px] font-bold tabular-nums">{brl(valor)}</div>
        {s === "atrasado" && enc.total > Number(b.valor) && <div className="text-meta text-tinta2 tabular-nums">aluguel {brl(b.valor)} + multa/juros</div>}
      </div>
      {(admin || b.status === "pago") && b.status !== "cancelado" && (
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1 [&>*]:flex-1 lg:[&>*]:flex-none">
          {b.status === "pago" ? (
            <>
              <BotaoRecibo dados={{ locadora: cfg.locadora_nome, inquilino: b.inquilino, kitnet: b.kitnet, referente: `Aluguel de ${competenciaBR(b.competencia)}`, valor: Number(b.valor_pago ?? b.valor), forma: b.forma_pagamento ?? "—", data: b.pago_em ?? b.vencimento, obs: b.observacao, endereco: cfg.endereco_imovel }} />
              {admin && <BotaoWhats compacto href={linkWhatsApp(b.telefone, mensagemCobranca(b, cfg, "recibo"))} rotulo="Enviar recibo" />}
              {admin && <BotaoAcao className="btn-ghost" acao={desfazerPagamento.bind(null, b.id)} confirmar="Desfazer este pagamento?">Desfazer</BotaoAcao>}
            </>
          ) : (
            <>
              {urgente && <BotaoWhats href={linkWhatsApp(b.telefone, mensagemCobranca(b, cfg))} rotulo={s === "atrasado" ? "Cobrar" : "Lembrar"} rotuloLongo="no WhatsApp" onEnviar={marcarLembrete.bind(null, b.id)} />}
              <BotaoPagamento id={b.id} valor={valor} hoje={hojeISO()} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
