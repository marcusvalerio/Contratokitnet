/** Símbolo: a porta da kitnet, em arco, sobre um bloco grafite. A maçaneta coral é o "quitado". */
export const PORTA = "M19 52V31a13 13 0 0 1 26 0v21z";
export function Simbolo({ tamanho = 36, mono }: { tamanho?: number; mono?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <rect width="64" height="64" rx="16" fill={mono ? "currentColor" : "#111113"} />
      <path d={PORTA} fill="#ebe9e4" />
      <circle cx="38.5" cy="42" r="3.4" fill={mono ? "#111113" : "#ff4f00"} />
    </svg>
  );
}

export function Logo({ claro, tamanho = 36, sub }: { claro?: boolean; tamanho?: number; sub?: string | null }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Simbolo tamanho={tamanho} />
      <div className="min-w-0 leading-none">
        <div className={`text-[17px] tracking-[-.03em] ${claro ? "text-cal" : "text-tinta"}`}>
          <span className="font-semibold">Gera</span><span className="font-light">Kitnet</span>
        </div>
        {sub && <div className={`mt-1 truncate text-meta ${claro ? "text-cal/70" : "text-tinta3"}`}>{sub}</div>}
      </div>
    </div>
  );
}
