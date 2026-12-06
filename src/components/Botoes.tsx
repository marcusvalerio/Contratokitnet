"use client";
import { useTransition } from "react";
import { MessageCircle, Loader2 } from "lucide-react";
import { useToast } from "./Toast";

/** Abre o WhatsApp. O app não sabe se a mensagem saiu, então pergunta na volta. */
export function BotaoWhats({ href, onEnviar, onConfirmar, rotulo = "WhatsApp", rotuloLongo }: {
  href: string; onEnviar?: () => Promise<void>; onConfirmar?: () => Promise<void>; rotulo?: string; rotuloLongo?: string; compacto?: boolean;
}) {
  const toast = useToast();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn-whats"
      onClick={() => {
        onEnviar?.().catch(() => {});
        if (onConfirmar) setTimeout(() => toast({ tipo: "pergunta", texto: "Mandou a mensagem?", dur: 15000, acao: { rotulo: "Sim, mandei", fn: onConfirmar } }), 800);
      }}>
      <MessageCircle size={18} /> {rotulo}{rotuloLongo && <span className="max-sm:hidden">&nbsp;{rotuloLongo}</span>}
    </a>
  );
}

/** Ação com carregando que não muda a largura do botão; erro vira aviso, não alert(). Ações perigosas usam `confirmar` com desfazer no lugar. */
export function BotaoAcao({ acao, children, confirmar, className = "btn-ghost", ok }: {
  acao: () => Promise<void>; children: React.ReactNode; confirmar?: string; className?: string; ok?: string;
}) {
  const [pend, iniciar] = useTransition();
  const toast = useToast();
  return (
    <button type="button" className={`relative ${className}`} disabled={pend} aria-busy={pend}
      onClick={() => {
        if (confirmar && !window.confirm(confirmar)) return;
        iniciar(async () => { try { await acao(); if (ok) toast({ tipo: "ok", texto: ok }); } catch (e) { toast({ tipo: "erro", texto: (e as Error).message || "Não deu certo. Tente de novo." }); } });
      }}>
      <span className={pend ? "opacity-0" : ""}>{children}</span>
      {pend && <Loader2 size={18} className="absolute inset-0 m-auto animate-spin" aria-hidden />}
    </button>
  );
}
