"use client";
import { useActionState } from "react";

type Campo = { name: string; label: string; type?: string; autoComplete?: string };
export function FormAuth({ action, campos, botao, extra }: {
  action: (s: unknown, fd: FormData) => Promise<{ erro?: string } | undefined>;
  campos: Campo[]; botao: string; extra?: Record<string, string>;
}) {
  const [estado, enviar, pendente] = useActionState(action, undefined);
  return (
    <form action={enviar} className="space-y-4">
      {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {campos.map((c) => (
        <div key={c.name}>
          <label className="label">{c.label}</label>
          <input className="input" name={c.name} type={c.type ?? "text"} autoComplete={c.autoComplete} required />
        </div>
      ))}
      {estado?.erro && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{estado.erro}</p>}
      <button className="btn-primary w-full" disabled={pendente}>{pendente ? "Aguarde…" : botao}</button>
    </form>
  );
}
