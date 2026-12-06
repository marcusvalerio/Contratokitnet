"use client";
import { useEffect, useState } from "react";

/** A porta abre e a câmera atravessa até a tela do mês. 1,7 s, uma vez por dia, toque pula, some com "reduzir movimento". */
export function Abertura() {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    const hoje = new Date().toDateString();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || localStorage.getItem("gk-abertura-dia") === hoje) return;
    setVer(true);
    // marca como vista só no fim: se a tela trocar no meio (redirecionamento), a abertura toca de novo na próxima
    const t = setTimeout(() => { localStorage.setItem("gk-abertura-dia", hoje); setVer(false); }, 1750);
    return () => clearTimeout(t);
  }, []);
  if (!ver) return null;
  return (
    <div className="ab" aria-hidden onClick={() => { localStorage.setItem("gk-abertura-dia", new Date().toDateString()); setVer(false); }}>
      <div className="ab-cena"><div className="ab-vao"><span className="ab-batente" /><span className="ab-folha"><i /></span></div></div>
    </div>
  );
}
