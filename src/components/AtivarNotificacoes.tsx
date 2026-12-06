"use client";
import { useEffect, useState } from "react";
import { Bell, BellRing } from "lucide-react";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
type Estado = "carregando" | "indisponivel" | "ativo" | "inativo" | "negado";

/** variante "banner" aparece no Painel só quando há algo a fazer; "linha" fica em Ajustes. */
export function AtivarNotificacoes({ variante = "linha" }: { variante?: "banner" | "linha" }) {
  const [estado, setEstado] = useState<Estado>("carregando");
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) return setEstado("indisponivel");
    if (Notification.permission === "denied") return setEstado("negado");
    navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setEstado(s ? "ativo" : "inativo"));
  }, []);
  async function ativar() {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setEstado("negado");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!) });
    const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
    setEstado(r.ok ? "ativo" : "inativo");
    if (r.ok) fetch("/api/push");
  }
  if (variante === "banner") {
    if (estado !== "inativo") return null;
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-borda bg-white p-4">
        <Bell size={20} className="text-tinta underline decoration-coral decoration-2 underline-offset-4" />
        <p className="min-w-48 flex-1">Receba um aviso às 9h quando um aluguel estiver para vencer.</p>
        <button className="btn-primary" onClick={ativar}>Ativar avisos</button>
      </div>
    );
  }
  if (estado === "carregando") return null;
  if (estado === "ativo") return <span className="badge bg-pago-bg text-pago"><BellRing size={14} /> Avisos ligados neste aparelho</span>;
  if (estado === "indisponivel") return <span className="text-meta text-tinta2">Instale o app na tela inicial para receber avisos.</span>;
  if (estado === "negado") return <span className="text-meta text-tinta2">Os avisos estão bloqueados nas configurações do navegador deste aparelho.</span>;
  return <button className="btn-primary" onClick={ativar}><Bell size={16} /> Ativar avisos</button>;
}
