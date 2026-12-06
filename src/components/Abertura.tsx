"use client";
import { useEffect, useRef, useState } from "react";

const CHAVE = "gk-abertura-dia";
const vibra = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* sem vibração */ } };

/** Abertura (proposta C da banca): a porta aparece, a maçaneta acende; ela toca, gira a maçaneta ou espera, e a porta abre.
 *  ~2,2 s, uma vez por dia, "Pular" sempre visível, some com "reduzir movimento". */
export function Abertura() {
  const [ver, setVer] = useState(false);
  const raiz = useRef<HTMLDivElement>(null), palco = useRef<HTMLDivElement>(null), folha = useRef<HTMLDivElement>(null),
    mac = useRef<HTMLDivElement>(null), luz = useRef<HTMLDivElement>(null), dica = useRef<HTMLParagraphElement>(null);
  const st = useRef({ aberta: false, tocou: false, timers: [] as number[], drag: null as null | { x: number; y: number; moveu: boolean; clic: boolean; a: number } });

  useEffect(() => {
    const hoje = new Date().toDateString();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || localStorage.getItem(CHAVE) === hoje) return;
    setVer(true);
  }, []);

  const fim = () => {
    localStorage.setItem(CHAVE, new Date().toDateString());
    raiz.current?.classList.add("some");
    setTimeout(() => setVer(false), 360);
  };
  const porAngulo = (a: number) => { if (folha.current) folha.current.style.transform = `rotateY(${-a}deg)`; if (luz.current) luz.current.style.opacity = String(Math.min(1, a / 40)); };
  const abrir = (de = 0) => {
    const s = st.current; if (s.aberta) return; s.aberta = true; s.timers.forEach(clearTimeout); vibra(18);
    mac.current?.classList.add("lit"); mac.current?.style.setProperty("--r", "-40deg");
    if (folha.current) folha.current.style.transition = "none";
    const t0 = performance.now();
    const passo = (agora: number) => {
      const k = Math.min(1, (agora - t0) / 520), e = 1 - Math.pow(1 - k, 3);
      porAngulo(de + (105 - de) * e);
      if (k < 1) requestAnimationFrame(passo); else { palco.current?.classList.add("zoom"); setTimeout(fim, 380); }
    };
    requestAnimationFrame(passo);
  };

  useEffect(() => {
    if (!ver) return;
    const s = st.current, later = (f: () => void, ms: number) => s.timers.push(window.setTimeout(f, ms));
    requestAnimationFrame(() => requestAnimationFrame(() => folha.current?.classList.add("in")));
    later(() => raiz.current?.classList.add("pronta"), 250);
    later(() => { mac.current?.classList.add("lit"); vibra(8); }, 650);
    later(() => { if (!s.tocou && dica.current) dica.current.textContent = "Ou gire a maçaneta para baixo"; }, 1000);
    later(() => { if (!s.tocou) abrir(); }, 1500);
    return () => s.timers.forEach(clearTimeout);
  }, [ver]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ver) return null;
  const s = st.current;
  return (
    <div ref={raiz} className="ab" aria-label="Abertura do GeraKitnet">
      <button className="absolute right-3 top-[max(14px,env(safe-area-inset-top))] min-h-12 rounded-[12px] bg-white/60 px-5 text-[17px] text-tinta2"
        onClick={() => { s.aberta = true; s.timers.forEach(clearTimeout); fim(); }}>Pular</button>
      <div ref={palco} className="ab-palco">
        <div className="ab-moldura"><div ref={luz} className="ab-luz" /></div>
        <div ref={folha} className="ab-folha" role="button" tabIndex={0} aria-label="Abrir a porta"
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } }}
          onPointerDown={(e) => { if (s.aberta) return; s.tocou = true; s.timers.forEach(clearTimeout); mac.current?.classList.add("lit"); s.drag = { x: e.clientX, y: e.clientY, moveu: false, clic: false, a: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            const d = s.drag; if (!d || s.aberta) return;
            const amt = Math.max(e.clientY - d.y, (d.x - e.clientX) * 0.8); if (Math.abs(amt) > 6) d.moveu = true;
            const rot = Math.max(0, Math.min(50, amt * 0.9)); mac.current?.style.setProperty("--r", `${-rot}deg`);
            if (rot >= 45 && !d.clic) { d.clic = true; vibra(12); if (dica.current) dica.current.textContent = "Solte para abrir"; }
            d.a = Math.max(0, Math.min(35, (amt - 20) * 0.5)); if (folha.current) folha.current.style.transition = "none"; porAngulo(d.a);
          }}
          onPointerUp={() => {
            const d = s.drag; s.drag = null; if (!d || s.aberta) return;
            if (!d.moveu || d.clic) abrir(d.a);
            else { if (folha.current) folha.current.style.transition = "transform .4s var(--ease-placa)"; porAngulo(0); mac.current?.style.setProperty("--r", "0deg"); if (dica.current) dica.current.textContent = "Gire mais um pouco, ou só toque"; }
          }}>
          <div ref={mac} className="ab-mac"><i /></div>
        </div>
      </div>
      <div className="ab-txt text-center">
        <div className="text-[28px] font-medium tracking-[-.02em]">Gera<span className="font-normal">Kitnet</span></div>
        <p ref={dica} className="mt-1 min-h-6 text-[17px] text-tinta2">Toque na porta para entrar</p>
      </div>
    </div>
  );
}
