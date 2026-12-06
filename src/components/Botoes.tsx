"use client";
import { useTransition } from "react";
import { MessageCircle } from "lucide-react";

export function BotaoWhats({ href, onEnviar, rotulo = "WhatsApp", rotuloLongo }: {
  href: string; onEnviar?: () => Promise<void>; rotulo?: string; rotuloLongo?: string; compacto?: boolean;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => { onEnviar?.().catch(() => {}); }}
      className="btn-whats">
      <MessageCircle size={18} /> {rotulo}{rotuloLongo && <span className="max-sm:hidden">&nbsp;{rotuloLongo}</span>}
    </a>
  );
}

export function BotaoAcao({ acao, children, confirmar, className = "btn-ghost" }: {
  acao: () => Promise<void>; children: React.ReactNode; confirmar?: string; className?: string;
}) {
  const [pend, iniciar] = useTransition();
  return (
    <button type="button" className={className} disabled={pend}
      onClick={() => { if (confirmar && !confirm(confirmar)) return; iniciar(async () => { try { await acao(); } catch (e) { alert((e as Error).message); } }); }}>
      {pend ? "…" : children}
    </button>
  );
}
