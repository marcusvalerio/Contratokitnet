"use client";
import { useEffect, useState } from "react";

/**
 * Abertura: a placa cai e bate na parede, o esmalte é pintado,
 * o prego coral é cravado, o nome se estica e duas cortinas sobem.
 * Toca uma vez por sessão do navegador; um toque pula. Sem movimento
 * para quem pediu menos movimento no sistema.
 */
const DURACAO = 2900;
// Roda antes da primeira pintura: decide se a abertura toca nesta sessão.
const DECIDE = `try{var d=document.documentElement;if(sessionStorage.getItem("gk-abertura")||matchMedia("(prefers-reduced-motion: reduce)").matches)d.setAttribute("data-sem-abertura","");sessionStorage.setItem("gk-abertura","1")}catch(e){}`;

export function Abertura() {
  const [fase, setFase] = useState<"oculta" | "tocando" | "saindo">("tocando");

  useEffect(() => {
    if (document.documentElement.hasAttribute("data-sem-abertura")) return setFase("oculta");
    const t = setTimeout(() => setFase("oculta"), DURACAO);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (fase !== "saindo") return;
    const t = setTimeout(() => setFase("oculta"), 380);
    return () => clearTimeout(t);
  }, [fase]);

  if (fase === "oculta") return null;
  const letras = (s: string, base: number, peso: number) =>
    [...s].map((c, i) => (
      <span key={i} className="ab-letra" style={{ animationDelay: `${base + i * 45}ms`, fontWeight: peso }}>{c}</span>
    ));

  return (
    <>
    <script dangerouslySetInnerHTML={{ __html: DECIDE }} />
    <div
      className={`ab ${fase === "saindo" ? "ab-pula" : ""}`}
      onClick={() => setFase("saindo")}
      role="presentation"
      aria-hidden="true"
    >
      <div className="ab-palco">
        <div className="ab-tremor">
          <svg className="ab-placa" viewBox="0 0 96 72" width="168" height="126">
            <rect width="96" height="72" rx="10" fill="#2340C8" />
            <rect className="ab-traco" pathLength={1} x="8" y="8" width="80" height="56" rx="6" fill="none" stroke="#fff" strokeWidth="4" style={{ animationDelay: "480ms" }} />
            <path className="ab-traco" pathLength={1} d="M62 27.5 A17 17 0 1 0 62 44.5" fill="none" stroke="#fff" strokeWidth="9" style={{ animationDelay: "720ms" }} />
            <path className="ab-traco" pathLength={1} d="M48 36 H62 V44.5" fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="miter" style={{ animationDelay: "980ms" }} />
            <circle className="ab-onda" cx="79" cy="17" r="7" fill="none" stroke="#FF6A3D" strokeWidth="2" />
            <circle className="ab-prego" cx="79" cy="17" r="7" fill="#FF6A3D" />
          </svg>
        </div>
        <div className="ab-nome">
          {letras("Gera", 1250, 800)}
          {letras("Kitnet", 1430, 400)}
        </div>
        <div className="ab-linha" />
      </div>
      <div className="ab-cortina ab-coral" />
      <div className="ab-cortina ab-azul" />
    </div>
    </>
  );
}
