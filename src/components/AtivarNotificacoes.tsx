"use client";
import { useEffect, useState } from "react";
import { Bell, BellRing } from "lucide-react";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };

export function AtivarNotificacoes() {
  const [estado, setEstado] = useState<"carregando" | "indisponivel" | "ativo" | "inativo" | "negado">("carregando");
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
    if (r.ok) fetch("/api/push?teste=1");
  }
  if (estado === "carregando") return null;
  if (estado === "ativo") return <span className="badge gap-1 bg-verde-100 px-3 py-1.5 text-verde-700"><BellRing size={14} /> Avisos ligados</span>;
  if (estado === "indisponivel") return <span className="text-xs text-black/45">Para receber avisos, instale o app na tela inicial.</span>;
  if (estado === "negado") return <span className="text-xs text-red-700">Notificações bloqueadas nas configurações do navegador.</span>;
  return <button className="btn-ghost" onClick={ativar}><Bell size={16} /> Ativar avisos</button>;
}
