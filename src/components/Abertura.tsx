"use client";
import { useEffect, useState } from "react";
import { PORTA } from "./Logo";

/**
 * Abertura: o bloco cai e bate, a porta é desenhada e preenchida,
 * a maçaneta coral é cravada, o nome se estica e duas cortinas sobem.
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
          <svg className="ab-placa" viewBox="0 0 64 64" width="132" height="132">
            <rect width="64" height="64" rx="16" fill="#1B1B1F" />
            <path className="ab-traco" pathLength={1} d={PORTA} fill="none" stroke="#F2F0EC" strokeWidth="2.5" style={{ animationDelay: "480ms" }} />
            <path className="ab-porta" d={PORTA} fill="#F2F0EC" />
            <circle className="ab-onda" cx="38.5" cy="42" r="3.4" fill="none" stroke="#FD754D" strokeWidth="1.2" />
            <circle className="ab-prego" cx="38.5" cy="42" r="3.4" fill="#FD754D" />
          </svg>
        </div>
        <div className="ab-nome">
          {letras("Gera", 1250, 600)}
          {letras("Kitnet", 1430, 300)}
        </div>
        <div className="ab-linha" />
      </div>
      <div className="ab-cortina ab-coral" />
      <div className="ab-cortina ab-azul" />
    </div>
    </>
  );
}
