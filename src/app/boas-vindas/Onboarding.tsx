"use client";
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Minus, Plus, X } from "lucide-react";
import { concluirOnboarding } from "../(app)/actions";
import { Logo } from "@/components/Logo";
import { cpfValido } from "@/lib/convite-cliente";
import { lerLegado, receberDoLink, type Legado } from "@/lib/legado";

type Cfg = Record<"locadora_nome" | "locadora_cpf" | "locadora_telefone" | "chave_pix" | "endereco_imovel" | "cidade_assinatura", string>;
type Morador = { porta: number; nome: string; telefone: string; valor: number; dia: number };

const so = (v: string) => v.replace(/\D/g, "");
const mCpf = (v: string) => so(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
const mTel = (v: string) => { const d = so(v).slice(0, 11); if (d.length < 3) return d ? "(" + d : ""; const r = d.slice(2); return `(${d.slice(0, 2)}) ` + (r.length > 5 ? r.slice(0, -4) + "-" + r.slice(-4) : r); };
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const vibra = (p: number | number[]) => { try { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(p); } catch { /* */ } };
const reduz = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const faltam = (n: number) => `Faltam ${n} número${n > 1 ? "s" : ""}.`;

// regra de cada campo: true = certo; string = o que falta; null = vazio
const REGRAS: Record<string, (v: string) => true | string | null> = {
  locadora_nome: (v) => v.trim().split(/\s+/).length >= 2 ? true : v.trim() ? "Coloque nome e sobrenome." : null,
  locadora_cpf: (v) => { const d = so(v); if (!d) return null; if (d.length < 11) return faltam(11 - d.length); return cpfValido(d) || "Esse CPF não confere. Confira os números."; },
  locadora_telefone: (v) => { const d = so(v); if (!d) return null; return d.length >= 10 || faltam(10 - d.length); },
  chave_pix: (v) => v.trim().length >= 5 || (v.trim() ? "Chave muito curta." : null),
};
const OK_MSG: Record<string, string> = { locadora_cpf: "CPF confere.", locadora_telefone: "As cobranças saem deste número." };
const DICA: Record<string, string> = { locadora_cpf: "Só números. Os pontos aparecem sozinhos.", chave_pix: "Vai junto na mensagem de cobrança." };

/** Primeiro acesso (proposta C da banca): cada campo certo acende uma maçaneta, as portas nascem com mola,
 *  ela marca quem já mora em cada porta, e no fim as portas voam para a tela final. Nada vem preenchido com dados de outra pessoa. */
export function Onboarding({ primeiroNome, cfg }: { primeiroNome: string; cfg: Cfg }) {
  const [passo, setPasso] = useState(0), [dir, setDir] = useState(1);
  const [v, setV] = useState<Cfg>(cfg);
  const [estrito, setEstrito] = useState<Record<string, boolean>>({});
  const [qtd, setQtd] = useState(4), [valor, setValor] = useState("");
  const [moradores, setMoradores] = useState<Record<number, Morador>>({});
  const [aberta, setAberta] = useState<number | null>(null);
  const [res, enviar, pend] = useActionState(concluirOnboarding, {});
  const titulo = useRef<HTMLHeadingElement>(null), numRef = useRef<HTMLOutputElement>(null), retratos = useRef<DOMRect[] | null>(null);
  const router = useRouter();
  const [legado, setLegado] = useState<Legado[]>([]);
  useEffect(() => { receberDoLink(); const l = lerLegado(); if (l.pessoas.length || l.kitnets) { setLegado(l.pessoas); if (l.kitnets) setQtd(Math.min(60, l.kitnets)); } }, []);

  const estado = (k: string) => REGRAS[k](v[k as keyof Cfg]);
  const okCount = Object.keys(REGRAS).filter((k) => estado(k) === true).length;
  const ir = (n: number) => { setDir(n > passo ? 1 : -1); setPasso(n); vibra(8); window.scrollTo(0, 0); };
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, [passo]);
  useEffect(() => { if (res.primeira !== undefined) { retratos.current = [...document.querySelectorAll(".ob-grade .ob-d")].map((e) => e.getBoundingClientRect()); ir(4); } }, [res]); // eslint-disable-line react-hooks/exhaustive-deps

  const continuar1 = () => {
    const ruins = Object.keys(REGRAS).filter((k) => estado(k) !== true && (k === "locadora_nome" || estado(k) !== null));
    setEstrito(Object.fromEntries(Object.keys(REGRAS).map((k) => [k, true])));
    if (ruins.length) { vibra([20, 40, 20]); document.getElementById(ruins[0])?.focus(); return; }
    ir(2);
  };
  const mola = (el: HTMLElement | null, de: number, escala = false) => {
    if (!el || reduz()) return; let x = de, vel = 0, t = performance.now();
    const k = escala ? 600 : 380, c = escala ? 20 : 18;
    const tick = (agora: number) => { const dt = Math.min(0.032, (agora - t) / 1000); t = agora; vel += (-k * x - c * vel) * dt; x += vel * dt;
      el.style.transform = escala ? `scale(${1 + x})` : `translateY(${x}px)`; if (Math.abs(x) > 0.001 || Math.abs(vel) > 0.01) requestAnimationFrame(tick); else el.style.transform = ""; };
    requestAnimationFrame(tick);
  };
  const mudaQtd = (n: number) => {
    const novo = Math.max(1, Math.min(60, n));
    if (novo === qtd) { vibra([15, 30, 15]); mola(numRef.current, n > qtd ? -0.12 : 0.12, true); return; }
    mola(numRef.current, (novo > qtd ? -1 : 1) * 18); vibra(6); setQtd(novo);
    setMoradores((m) => Object.fromEntries(Object.entries(m).filter(([p]) => Number(p) <= novo)));
  };
  const segurar = (delta: number) => {
    let t: number, iv: number;
    return { onPointerDown: () => { t = window.setTimeout(() => { iv = window.setInterval(() => document.getElementById(delta > 0 ? "ob-mais" : "ob-menos")?.click(), 110); }, 450); },
      onPointerUp: () => { clearTimeout(t); clearInterval(iv); }, onPointerLeave: () => { clearTimeout(t); clearInterval(iv); }, onPointerCancel: () => { clearTimeout(t); clearInterval(iv); } };
  };
  const valorNum = Number(so(valor)) || 0;
  const n2 = (i: number) => String(i).padStart(2, "0");
  const lista = Object.values(moradores);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between"><Logo tamanho={32} />
        <div className="ob-prog flex gap-2" role="img" aria-label={`Passo ${passo + 1} de 5`}>
          {[0, 1, 2, 3, 4].map((i) => <b key={i} className={i < passo || (passo === 1 && i === 1 && okCount === 4) ? "on" : i === passo ? "cur" : ""} />)}
        </div>
      </div>
      <form action={enviar} className="flex flex-1 flex-col">
        {(["locadora_nome", "locadora_cpf", "locadora_telefone", "chave_pix", "endereco_imovel", "cidade_assinatura"] as const).map((k) => <input key={k} type="hidden" name={k} value={v[k]} />)}
        <input type="hidden" name="quantidade" value={qtd} /><input type="hidden" name="valor" value={valorNum || ""} />
        <input type="hidden" name="moradores" value={JSON.stringify(lista)} />
        <div key={passo} className="ob-passo flex flex-1 flex-col pt-6" style={{ ["--dir" as string]: dir }}>

          {passo === 0 && <>
            <div className="rotulo">Primeiro acesso</div>
            <h1 ref={titulo} tabIndex={-1} className="mt-1 text-[32px] font-medium leading-[1.1] tracking-[-.025em] outline-none">Olá, {primeiroNome}! Vamos abrir as suas portas.</h1>
            <svg className="my-6 h-[160px] w-[120px]" viewBox="0 0 120 160" aria-hidden><path d="M0 60a60 60 0 0 1 120 0v100H0z" fill="#111113" /><circle cx="92" cy="96" r="8" fill="#ff4f00" /></svg>
            <p className="text-[18px] text-tinta2">Três coisas rápidas. Depois o app mostra suas kitnets, quem pagou e quem falta.</p>
            <ul className="mt-6 grid gap-4">
              {[["1", "Seus dados", "Vão no contrato e na cobrança."], ["2", "Quantas kitnets", "Cada uma vira uma porta."], ["3", "Quem já mora", "Coloque quem já está lá. Para os novos, você manda um link."]].map(([n, t, d]) => (
                <li key={n} className="flex gap-3.5"><span className="mono grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full border border-borda bg-white text-[15px]">{n}</span>
                  <div><div className="font-medium">{t}</div><div className="text-[16px] text-tinta2">{d}</div></div></li>))}
            </ul>
          </>}

          {passo === 1 && <>
            <div className="rotulo">Passo 1 de 3</div>
            <h1 ref={titulo} tabIndex={-1} className="mt-1 text-[32px] font-medium tracking-[-.025em] outline-none">Seus dados</h1>
            <p className="mt-2 text-[18px] text-tinta2">Cada campo certo acende uma maçaneta.</p>
            {([["locadora_nome", "Seu nome completo", "name", undefined, "Nome e sobrenome"], ["locadora_cpf", "CPF", "off", "numeric", "000.000.000-00"],
              ["locadora_telefone", "WhatsApp", "tel", "tel", "(00) 00000-0000"], ["chave_pix", "Chave Pix para receber", "off", undefined, "CPF, celular ou e-mail"]] as const).map(([k, r, ac, im, ph]) => {
              const e = estado(k), ok = e === true, ruim = typeof e === "string" && (estrito[k] || (k === "locadora_cpf" && so(v[k]).length === 11));
              const msg = ok ? OK_MSG[k] ?? DICA[k] : typeof e === "string" && (ruim || k === "locadora_cpf" || k === "locadora_telefone") ? e : DICA[k];
              return (
                <label key={k} className={`ob-campo relative mt-4 block ${ok ? "ok" : ""} ${ruim ? "bad" : ""}`}>
                  <span className="mb-1.5 flex items-center gap-2 text-[16px] font-medium"><span className="dot" aria-hidden />{r}</span>
                  <input id={k} className={`input !h-[58px] !pr-12 !text-[20px] ${k === "locadora_cpf" || k === "locadora_telefone" ? "mono" : ""}`} value={v[k]} placeholder={ph}
                    autoComplete={ac} inputMode={im} maxLength={200} aria-invalid={ruim || undefined}
                    onChange={(ev) => { const val = k === "locadora_cpf" ? mCpf(ev.target.value) : k === "locadora_telefone" ? mTel(ev.target.value) : ev.target.value;
                      const antes = REGRAS[k](v[k]) === true; setV({ ...v, [k]: val }); if (!antes && REGRAS[k](val) === true) vibra(10); }}
                    onBlur={() => setEstrito({ ...estrito, [k]: true })} />
                  <span className="chk absolute right-3.5 top-[44px] grid h-6 w-6 place-items-center rounded-full bg-[#1f7a4d] text-white" aria-hidden><Check size={15} strokeWidth={3} /></span>
                  <span className={`mt-1.5 block min-h-5 text-[15px] ${ruim ? "text-atraso-forte" : "text-tinta2"}`} aria-live="polite">{msg}</span>
                </label>
              );
            })}
          </>}

          {passo === 2 && <>
            <div className="rotulo">Passo 2 de 3</div>
            <h1 ref={titulo} tabIndex={-1} className="mt-1 text-[32px] font-medium tracking-[-.025em] outline-none">Suas portas</h1>
            <p className="mt-2 text-[18px] text-tinta2">Quantas kitnets você aluga?</p>
            <div className="mt-3 flex items-center gap-3.5">
              <button id="ob-menos" type="button" className="grid h-16 w-16 place-items-center rounded-[12px] border border-borda bg-white active:scale-95" aria-label="Menos uma" onClick={() => mudaQtd(qtd - 1)} {...segurar(-1)}><Minus size={28} /></button>
              <output ref={numRef} className="mono min-w-[84px] text-center text-[52px]" aria-live="polite">{qtd}</output>
              <button id="ob-mais" type="button" className="grid h-16 w-16 place-items-center rounded-[12px] border border-borda bg-white active:scale-95" aria-label="Mais uma" onClick={() => mudaQtd(qtd + 1)} {...segurar(1)}><Plus size={28} /></button>
              <span className="text-[16px] text-tinta2">kitnets</span>
            </div>
            <div className="ob-portas mt-4" aria-hidden>{Array.from({ length: qtd }, (_, i) => <Nasce key={i}><span className="ob-d">{n2(i + 1)}</span></Nasce>)}</div>
            {([["valor", "Aluguel mais comum (R$)", "É só um ponto de partida: no próximo passo cada kitnet ganha o seu valor.", "R$ 0"], ["endereco_imovel", "Endereço do prédio", "", "Rua e número"], ["cidade_assinatura", "Cidade", "", "Cidade, UF"]] as const).map(([k, r, d, ph]) => {
              const val = k === "valor" ? valor : v[k], ok = k === "valor" ? valorNum > 0 : val.trim().length >= 3;
              return (
                <label key={k} className={`ob-campo relative mt-4 block ${ok ? "ok" : ""}`}>
                  <span className="mb-1.5 flex items-center gap-2 text-[16px] font-medium"><span className="dot" aria-hidden />{r}</span>
                  <input className={`input !h-[58px] !text-[20px] ${k === "valor" ? "mono" : ""}`} value={val} placeholder={ph} inputMode={k === "valor" ? "numeric" : undefined}
                    autoComplete={k === "endereco_imovel" ? "street-address" : "off"} maxLength={200}
                    onChange={(ev) => k === "valor" ? setValor(so(ev.target.value).slice(0, 6) ? "R$ " + Number(so(ev.target.value).slice(0, 6)).toLocaleString("pt-BR") : "") : setV({ ...v, [k]: ev.target.value })} />
                  <span className="chk absolute right-3.5 top-[44px] grid h-6 w-6 place-items-center rounded-full bg-[#1f7a4d] text-white" aria-hidden><Check size={15} strokeWidth={3} /></span>
                  {d && <span className="mt-1.5 block text-[15px] text-tinta2">{d}</span>}
                </label>
              );
            })}
          </>}

          {passo === 3 && <>
            <div className="rotulo">Passo 3 de 3</div>
            <h1 ref={titulo} tabIndex={-1} className="mt-1 text-[32px] font-medium tracking-[-.025em] outline-none">Quem já mora?</h1>
            <p className="mt-2 text-[18px] text-tinta2">Toque na porta de quem já está lá e coloque o nome e o aluguel dessa kitnet. As vazias ficam para convidar depois.</p>
            {legado.length > 0 && <TrazerDoAntigo pessoas={legado} qtd={qtd} valorPadrao={valorNum} ocupadas={moradores}
              onUsar={(ms) => { setMoradores({ ...moradores, ...Object.fromEntries(ms.map((m) => [m.porta, m])) }); setLegado([]); vibra([8, 40, 8]); }} />}
            <div className="ob-portas ob-grade mt-5">{Array.from({ length: qtd }, (_, i) => {
              const p = i + 1, m = moradores[p];
              return <button key={p} type="button" onClick={() => { setAberta(p); vibra(6); }} aria-label={`Kitnet ${n2(p)}${m ? `: ${m.nome}` : ": vazia"}`}
                className={`ob-d ${m ? "solid" : ""} ${aberta === p ? "sel" : ""}`}>{n2(p)}</button>;
            })}</div>
            {lista.length > 0 && <ul className="mt-4 divide-y divide-linha rounded-2xl border border-borda bg-white">{lista.map((m) => (
              <li key={m.porta}><button type="button" onClick={() => setAberta(m.porta)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className="mono w-7 text-tinta2">{n2(m.porta)}</span><span className="min-w-0 flex-1 truncate">{m.nome}</span><span className="mono">{brl(m.valor)}</span></button></li>))}</ul>}
            <p className="mt-3 text-[16px] text-tinta2" aria-live="polite">{lista.length ? `${lista.length} de ${qtd} com morador.` : "Nenhuma marcada ainda. Pode pular se preferir."}</p>
            {aberta && <FichaMorador key={aberta} porta={aberta} inicial={moradores[aberta]} valorPadrao={valorNum}
              onSalvar={(m) => { setMoradores({ ...moradores, [m.porta]: m }); setAberta(null); vibra(10); }}
              onTirar={() => { const c = { ...moradores }; delete c[aberta]; setMoradores(c); setAberta(null); }}
              onFechar={() => setAberta(null)} />}
            {res.erro && <p role="alert" className="mt-3 text-atraso-forte">{res.erro}</p>}
          </>}

          {passo === 4 && <Pronto qtd={qtd} moradores={lista} valor={valorNum} de={retratos.current} titulo={titulo} />}
        </div>

        <div className="mt-8 flex gap-2.5">
          {passo >= 1 && passo <= 3 && <button type="button" className="grid h-14 w-14 shrink-0 place-items-center rounded-[12px] border border-borda bg-white" aria-label="Voltar" onClick={() => ir(passo - 1)}><ArrowLeft /></button>}
          {passo === 0 && <button type="button" className="btn-primary !h-14 flex-1 !text-[19px]" onClick={() => ir(1)}>Começar<ArrowRight size={18} /></button>}
          {passo === 1 && <button type="button" className="btn-primary !h-14 flex-1 !text-[19px]" onClick={continuar1}>{okCount === 4 ? <>Continuar<ArrowRight size={18} /></> : `Continuar · ${okCount} de 4`}</button>}
          {passo === 2 && <button type="button" className="btn-primary !h-14 flex-1 !text-[19px]" onClick={() => ir(3)}>Continuar<ArrowRight size={18} /></button>}
          {passo === 3 && <button type="submit" className="btn-primary !h-14 flex-1 !text-[19px]" disabled={pend}>{pend ? <Loader2 className="animate-spin" /> : <>{lista.length ? "Criar minhas portas" : "Pular e criar as portas"}<ArrowRight size={18} /></>}</button>}
          {passo === 4 && <div className="grid min-w-0 flex-1 gap-2">
            {res.vaga && <button type="button" className="btn-primary !h-14 !bg-coral !text-[18px] !whitespace-normal" onClick={() => router.push(`/kitnets/${res.vaga}`)}>Convidar para uma porta vazia</button>}
            <button type="button" className={`${res.vaga ? "btn-ghost" : "btn-primary"} !h-14 !text-[19px]`} onClick={() => router.push("/")}>Ir para o mês</button>
          </div>}
        </div>
      </form>
    </div>
  );
}

/** Inquilinos achados no app antigo: ela marca quem ainda mora e escolhe a porta de cada um. */
function TrazerDoAntigo({ pessoas, qtd, valorPadrao, ocupadas, onUsar }: { pessoas: Legado[]; qtd: number; valorPadrao: number; ocupadas: Record<number, Morador>; onUsar: (m: Morador[]) => void }) {
  const [sel, setSel] = useState(() => pessoas.map((p) => ({ ...p, marcado: p.ativo, porta: p.kitnet && p.kitnet <= qtd ? p.kitnet : 0 })));
  const usadas = (i: number) => new Set([...Object.keys(ocupadas).map(Number), ...sel.filter((s, j) => j !== i && s.marcado && s.porta).map((s) => s.porta)]);
  const prontos = sel.filter((s) => s.marcado && s.porta);
  return (
    <div className="ob-passo mt-4 rounded-[20px] border border-borda bg-white p-4" style={{ ["--dir" as string]: 0 }}>
      <div className="font-medium">Trouxemos {pessoas.length} {pessoas.length === 1 ? "pessoa" : "pessoas"} do app antigo</div>
      <p className="mt-1 text-[15px] text-tinta2">Marque quem ainda mora e confira a porta de cada um. Já deixamos marcado quem pagou nos últimos meses.</p>
      <ul className="mt-3 divide-y divide-linha">
        {sel.map((s, i) => {
          const tomadas = usadas(i);
          return (
            <li key={i} className="flex items-center gap-3 py-2.5">
              <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#111113]" checked={s.marcado} aria-label={`${s.nome} ainda mora`}
                onChange={(e) => setSel(sel.map((x, j) => j === i ? { ...x, marcado: e.target.checked } : x))} />
              <div className="min-w-0 flex-1"><div className="truncate font-medium">{s.nome}</div>
                <div className="text-[13px] text-tinta2">{s.valor ? brl(s.valor) : "sem valor"}{s.ultimo && ` · último registro ${s.ultimo}`}</div></div>
              <select className="input !h-12 !w-[104px] !px-2 !text-[16px]" value={s.porta} disabled={!s.marcado} aria-label={`Porta de ${s.nome}`}
                onChange={(e) => setSel(sel.map((x, j) => j === i ? { ...x, porta: Number(e.target.value) } : x))}>
                <option value={0}>Porta…</option>
                {Array.from({ length: qtd }, (_, k) => k + 1).map((n) => <option key={n} value={n} disabled={tomadas.has(n)}>{String(n).padStart(2, "0")}</option>)}
              </select>
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn-primary mt-3 !h-12 w-full" disabled={!prontos.length}
        onClick={() => onUsar(prontos.map((s) => ({ porta: s.porta, nome: s.nome, telefone: "", valor: s.valor || valorPadrao, dia: s.dia })))}>
        {prontos.length ? `Colocar ${prontos.length} nas portas` : "Marque e escolha a porta"}</button>
      <p className="mt-2 text-[13px] text-tinta2">O app antigo não guardava WhatsApp nem CPF. Depois você completa na ficha de cada inquilino.</p>
    </div>
  );
}

/** Porta nova entra com mola (só transform). */
function Nasce({ children }: { children: React.ReactNode }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = r.current; if (!el || reduz()) return;
    el.animate([{ transform: "scale(.5)", opacity: 0 }, { transform: "scale(1.08)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,0,0,1)" }); }, []);
  return <div ref={r}>{children}</div>;
}

function FichaMorador({ porta, inicial, valorPadrao, onSalvar, onTirar, onFechar }: { porta: number; inicial?: Morador; valorPadrao: number; onSalvar: (m: Morador) => void; onTirar: () => void; onFechar: () => void }) {
  const [nome, setNome] = useState(inicial?.nome ?? ""), [tel, setTel] = useState(inicial ? mTel(inicial.telefone) : ""),
    [valor, setValor] = useState(String(inicial?.valor ?? (valorPadrao || ""))), [dia, setDia] = useState(String(inicial?.dia ?? 10));
  const [erro, setErro] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: reduz() ? "auto" : "smooth", block: "nearest" }); ref.current?.querySelector("input")?.focus({ preventScroll: true }); }, []);
  const salvar = () => {
    if (nome.trim().length < 2) return setErro("Coloque o nome de quem mora.");
    if (so(tel).length < 10) return setErro("Coloque o WhatsApp com DDD.");
    const d = Number(dia); if (!(d >= 1 && d <= 31)) return setErro("O dia do pagamento vai de 1 a 31.");
    onSalvar({ porta, nome: nome.trim(), telefone: so(tel), valor: Number(so(valor)) || valorPadrao, dia: d });
  };
  return (
    <div ref={ref} className="ob-passo mt-4 rounded-[20px] border border-borda bg-white p-4" style={{ ["--dir" as string]: 0 }} role="group" aria-label={`Morador da kitnet ${String(porta).padStart(2, "0")}`}>
      <div className="flex items-center justify-between"><div className="font-medium">Kitnet {String(porta).padStart(2, "0")}</div>
        <button type="button" className="grid h-11 w-11 place-items-center rounded-[12px] text-tinta2" aria-label="Fechar" onClick={onFechar}><X /></button></div>
      <label className="mt-2 block"><span className="label">Nome de quem mora</span><input className="input !h-14 !text-[19px]" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={200} autoComplete="off" /></label>
      <label className="mt-3 block"><span className="label">WhatsApp</span><input className="input mono !h-14 !text-[19px]" inputMode="tel" placeholder="(00) 00000-0000" value={tel} onChange={(e) => setTel(mTel(e.target.value))} /></label>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block"><span className="label">Aluguel (R$)</span><input className="input mono !h-14 !text-[19px]" inputMode="numeric" value={valor} onChange={(e) => setValor(so(e.target.value).slice(0, 6))} /></label>
        <label className="block"><span className="label">Paga todo dia</span><input className="input mono !h-14 !text-[19px]" inputMode="numeric" value={dia} onChange={(e) => setDia(so(e.target.value).slice(0, 2))} /></label>
      </div>
      <p className="mt-2 text-[14px] text-tinta2">CPF e o resto dá para completar depois, na ficha do inquilino.</p>
      {erro && <p role="alert" className="mt-2 text-[15px] text-atraso-forte">{erro}</p>}
      <div className="mt-3 flex gap-2">
        {inicial && <button type="button" className="btn-ghost !h-12" onClick={onTirar}>Está vazia</button>}
        <button type="button" className="btn-primary !h-12 flex-1" onClick={salvar}>Guardar</button>
      </div>
    </div>
  );
}

/** Final: as portas do passo anterior voam para cá, escurecem uma a uma e soltam confete de portas. */
function Pronto({ qtd, moradores, valor, de, titulo }: { qtd: number; moradores: Morador[]; valor: number; de: DOMRect[] | null; titulo: React.RefObject<HTMLHeadingElement | null> }) {
  const grade = useRef<HTMLDivElement>(null), cf = useRef<HTMLDivElement>(null);
  const [acesas, setAcesas] = useState(reduz() ? qtd : 0);
  const ocupadas = new Set(moradores.map((m) => m.porta));
  const total = moradores.reduce((s, m) => s + m.valor, 0);
  useLayoutEffect(() => {
    const kids = [...(grade.current?.children ?? [])] as HTMLElement[];
    if (reduz() || !de) return;
    kids.forEach((d, i) => { const a = de[i], b = d.getBoundingClientRect(); if (!a) return;
      d.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: "none" }], { duration: 520, delay: i * 18, easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" }); });
    const ts = kids.map((_, i) => window.setTimeout(() => { setAcesas(i + 1); vibra(4); }, 420 + i * 70));
    ts.push(window.setTimeout(() => confete(cf.current), 420 + qtd * 70));
    return () => ts.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div ref={grade} className="ob-portas mt-2 !grid-cols-5" aria-hidden>{Array.from({ length: qtd }, (_, i) =>
      <span key={i} className={`ob-d !text-[14px] ${i < acesas && (ocupadas.size === 0 || ocupadas.has(i + 1)) ? "solid" : ""}`}>{String(i + 1).padStart(2, "0")}</span>)}</div>
    <h1 ref={titulo} tabIndex={-1} className="mt-6 text-[32px] font-medium leading-[1.1] tracking-[-.025em] outline-none">Suas {qtd} portas estão prontas.</h1>
    <p className="mono mt-2 text-[15px] text-tinta2">{moradores.length ? `${moradores.length} com morador · ${brl(total)} por mês` : valor ? `${qtd} × ${brl(valor)} = ${brl(qtd * valor)} por mês, com todas alugadas` : ""}</p>
    <p className="mt-3 text-[18px] text-tinta2">{qtd - moradores.length > 0 ? "Para as portas vazias, você manda um link no WhatsApp e o novo inquilino preenche os dados sozinho." : "Todas ocupadas. As cobranças do mês já estão na tela inicial."}</p>
    <div ref={cf} className="ob-cf" aria-hidden />
  </>;
}

function confete(box: HTMLDivElement | null) {
  if (!box || reduz()) return; vibra([10, 30, 10, 30, 40]);
  const W = innerWidth, H = innerHeight, cores = ["#111113", "#ff4f00", "#111113", "#dcd9d2"];
  for (let i = 0; i < 46; i++) {
    const p = document.createElement("i"); p.style.background = cores[i % 4]; p.style.left = W / 2 + "px"; p.style.top = H * 0.32 + "px"; box.appendChild(p);
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 260 + Math.random() * 320, dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp, r = (Math.random() - 0.5) * 720, s = 0.6 + Math.random() * 0.7;
    p.animate([{ transform: `translate(-50%,-50%) scale(${s})`, opacity: 1 }, { transform: `translate(calc(-50% + ${dx * 0.8}px),calc(-50% + ${dy * 0.8}px)) rotate(${r / 2}deg) scale(${s})`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy + H * 0.75}px)) rotate(${r}deg) scale(${s})`, opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => p.remove();
  }
}
