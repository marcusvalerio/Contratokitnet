"use client";
import { useEffect, useRef, useState } from "react";

const reduz = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Número que conta até o valor (900 ms, desacelerando). Sem animação em "reduzir movimento". */
export function Contador({ valor, moeda, sufixo = "" }: { valor: number; moeda?: boolean; sufixo?: string }) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    if (reduz() || !valor) return setV(valor);
    let raf = 0; const t0 = performance.now();
    const passo = (t: number) => { const p = Math.min(1, (t - t0) / 900); setV(valor * (1 - Math.pow(1 - p, 4))); if (p < 1) raf = requestAnimationFrame(passo); };
    setV(0); raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  if (!moeda) return <>{Math.round(v)}{sufixo}</>;
  const [int, dec] = v.toFixed(2).split(".");
  return <><span className="mr-1 align-[.35em] text-[42%] font-normal opacity-55">R$</span>{Number(int).toLocaleString("pt-BR")}<span className="text-[52%] opacity-55">,{dec}</span></>;
}

/** Luz que segue o cursor dentro do bloco (só ponteiro fino). */
export function Holofote({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || reduz() || !matchMedia("(pointer: fine)").matches) return;
    const mover = (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty("--x", `${e.clientX - r.left}px`); el.style.setProperty("--y", `${e.clientY - r.top}px`); };
    el.addEventListener("pointermove", mover); return () => el.removeEventListener("pointermove", mover);
  }, []);
  return <div ref={ref} className={`holofote ${className}`}>{children}</div>;
}
