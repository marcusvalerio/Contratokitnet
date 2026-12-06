/** Símbolo: placa esmaltada de número de porta com um "G" e o prego coral. */
export function Simbolo({ tamanho = 36, mono }: { tamanho?: number; mono?: boolean }) {
  const fundo = mono ? "none" : "#2340C8", traco = mono ? "currentColor" : "#fff";
  return (
    <svg width={tamanho} height={(tamanho * 72) / 96} viewBox="0 0 96 72" aria-hidden="true" className="shrink-0">
      <rect width="96" height="72" rx="10" fill={fundo} stroke={mono ? "currentColor" : "none"} strokeWidth={mono ? 4 : 0} />
      <rect x="8" y="8" width="80" height="56" rx="6" fill="none" stroke={traco} strokeWidth="4" />
      {/* G em arco de 270°, aberto à direita; o braço é um degrau de soleira */}
      <path d="M62 27.5 A17 17 0 1 0 62 44.5" fill="none" stroke={traco} strokeWidth="9" strokeLinecap="butt" />
      <path d="M48 36 H62 V44.5" fill="none" stroke={traco} strokeWidth="9" strokeLinejoin="miter" />
      <circle cx="79" cy="17" r="7" fill={mono ? "currentColor" : "#FF6A3D"} />
    </svg>
  );
}

export function Logo({ claro, tamanho = 40, sub }: { claro?: boolean; tamanho?: number; sub?: string | null }) {
  return (
    <div className="flex items-center gap-3">
      <Simbolo tamanho={tamanho} />
      <div className="leading-none">
        <div className={`text-[20px] ${claro ? "text-cal" : "text-tinta"}`} style={{ fontVariationSettings: '"wdth" 125' }}>
          <span className="font-extrabold">Gera</span><span className="font-normal">Kitnet</span>
        </div>
        {sub && <div className={`mt-1 truncate text-meta ${claro ? "text-cal/70" : "text-tinta2"}`}>{sub}</div>}
      </div>
    </div>
  );
}
