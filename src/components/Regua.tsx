/** Régua de traços: um traço por item real (cobrança, kitnet). Nada de barra de progresso genérica. */
export type Traco = { cor: string; titulo?: string };
export function Regua({ tracos, total = 0, vazio = "#E4E1DA" }: { tracos: Traco[]; total?: number; vazio?: string }) {
  const lista: Traco[] = [...tracos, ...Array.from({ length: Math.max(0, total - tracos.length) }, () => ({ cor: vazio }))];
  return (
    <div className="regua" role="img" aria-label={tracos.map((t) => t.titulo).filter(Boolean).join(", ") || undefined}>
      {lista.map((t, i) => <i key={i} style={{ background: t.cor, animationDelay: `${300 + i * 40}ms` }} title={t.titulo} />)}
    </div>
  );
}
