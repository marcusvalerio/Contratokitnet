"use client";
import { useActionState, useEffect, useRef } from "react";

type Res = { erro?: string; ok?: string } | undefined;
export function FormAcao({ action, children, className, botao = "Salvar", aoConcluir, limpar }: {
  action: (s: unknown, fd: FormData) => Promise<Res>;
  children: React.ReactNode; className?: string; botao?: string | null;
  aoConcluir?: () => void; limpar?: boolean;
}) {
  const [estado, enviar, pendente] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado?.ok) { if (limpar) ref.current?.reset(); aoConcluir?.(); }
  }, [estado, limpar, aoConcluir]);
  return (
    <form ref={ref} action={enviar} className={className ?? "space-y-4"}>
      {children}
      {estado?.erro && <p className="rounded-lg bg-atraso-bg p-2 text-sm text-atraso">{estado.erro}</p>}
      {estado?.ok && <p className="rounded-lg bg-raso p-2 text-sm text-tinta underline decoration-coral decoration-2 underline-offset-4">{estado.ok}</p>}
      {botao && <button className="btn-primary w-full sm:w-auto" disabled={pendente}>{pendente ? "Salvando…" : botao}</button>}
    </form>
  );
}

export function Campo({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={className}><label className="label">{label}</label>{children}</div>;
}
