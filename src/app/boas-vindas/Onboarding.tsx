"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Minus, Plus } from "lucide-react";
import { concluirOnboarding } from "../(app)/actions";
import { Logo } from "@/components/Logo";

type Cfg = Record<"locadora_nome" | "locadora_cpf" | "locadora_telefone" | "chave_pix" | "endereco_imovel" | "cidade_assinatura", string>;
const PASSOS = ["Boas-vindas", "Você", "Suas portas", "Pronto"];

/** Primeiro acesso: 3 perguntas e as portas aparecem. Um passo por tela, voltar sempre possível, nada se perde. */
export function Onboarding({ primeiroNome, cfg }: { primeiroNome: string; cfg: Cfg }) {
  const [passo, setPasso] = useState(0), [dir, setDir] = useState(1);
  const [qtd, setQtd] = useState(4), [valor, setValor] = useState("");
  const [res, enviar, pend] = useActionState(concluirOnboarding, {});
  const form = useRef<HTMLFormElement>(null), titulo = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const ir = (n: number) => { setDir(n > passo ? 1 : -1); setPasso(n); };
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, [passo]);
  useEffect(() => { if (res.primeira !== undefined) ir(3); }, [res]); // eslint-disable-line react-hooks/exhaustive-deps
  const avancar1 = () => { if (form.current?.reportValidity()) ir(2); };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between"><Logo tamanho={32} />
        <ol className="flex gap-1.5" aria-label={`Passo ${passo + 1} de ${PASSOS.length}: ${PASSOS[passo]}`}>
          {PASSOS.map((p, i) => <li key={p} className={`ob-ponto ${i <= passo ? "ob-ponto-on" : ""}`} aria-hidden />)}
        </ol>
      </div>
      <form ref={form} action={enviar} className="flex flex-1 flex-col">
        <input type="hidden" name="quantidade" value={qtd} /><input type="hidden" name="valor" value={valor} />
        <div key={passo} className="ob-passo flex flex-1 flex-col pt-10" style={{ ["--dir" as string]: dir }}>
          {passo === 0 && <>
            <div className="rotulo">Primeiro acesso</div>
            <h1 ref={titulo} tabIndex={-1} className="titulo-tela mt-2 outline-none">Olá, {primeiroNome}.<br />Vamos abrir suas portas.</h1>
            <p className="mt-3 text-[17px] text-tinta2">São duas perguntas rápidas. Depois disso o app já mostra suas kitnets, quem pagou e quem falta.</p>
            <ul className="mt-8 space-y-4 text-[16px]">
              {[["1", "Seus dados", "Vão no contrato e na mensagem de cobrança."], ["2", "Quantas kitnets", "Cada uma vira uma porta na tela do mês."], ["3", "Primeiro inquilino", "Você manda um link e ele se cadastra sozinho."]].map(([n, t, d]) => (
                <li key={n} className="flex gap-3"><span className="mono grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[13px]">{n}</span><div><div className="font-medium">{t}</div><div className="text-tinta2">{d}</div></div></li>))}
            </ul>
          </>}
          <div hidden={passo !== 1} className="space-y-4">
            <div className="rotulo">Passo 1 de 2</div>
            <h1 ref={passo === 1 ? titulo : undefined} tabIndex={-1} className="titulo-tela outline-none">Seus dados</h1>
            <p className="text-tinta2">Aparecem no contrato. Dá para mudar depois em Ajustes.</p>
            <Campo n="locadora_nome" r="Seu nome completo" v={cfg.locadora_nome} req ac="name" />
            <Campo n="locadora_cpf" r="CPF" v={cfg.locadora_cpf} im="numeric" />
            <Campo n="locadora_telefone" r="WhatsApp" v={cfg.locadora_telefone} im="tel" ac="tel" />
            <Campo n="chave_pix" r="Chave Pix para receber" v={cfg.chave_pix} dica="Vai junto na mensagem de cobrança." />
          </div>
          <div hidden={passo !== 2} className="space-y-5">
            <div className="rotulo">Passo 2 de 2</div>
            <h1 ref={passo === 2 ? titulo : undefined} tabIndex={-1} className="titulo-tela outline-none">Suas portas</h1>
            <div>
              <div className="label">Quantas kitnets você aluga?</div>
              <div className="mt-2 flex items-center gap-3">
                <button type="button" className="btn-ghost !h-14 !w-14 !p-0" aria-label="Menos uma" onClick={() => setQtd(Math.max(1, qtd - 1))}><Minus /></button>
                <output className="mono w-16 text-center text-[34px]" aria-live="polite">{qtd}</output>
                <button type="button" className="btn-ghost !h-14 !w-14 !p-0" aria-label="Mais uma" onClick={() => setQtd(Math.min(60, qtd + 1))}><Plus /></button>
              </div>
            </div>
            <div className="ob-portas" aria-hidden>{Array.from({ length: qtd }, (_, i) => <span key={i} className="ob-porta"><b>{String(i + 1).padStart(2, "0")}</b></span>)}</div>
            <label className="block"><span className="label">Aluguel mais comum (R$)</span>
              <input className="input mt-1" inputMode="decimal" placeholder="750,00" value={valor} onChange={(e) => setValor(e.target.value)} />
              <span className="text-meta text-tinta2">Serve de sugestão no contrato. Cada kitnet pode ter o seu.</span></label>
            <Campo n="endereco_imovel" r="Endereço do prédio" v={cfg.endereco_imovel} ac="street-address" />
            <Campo n="cidade_assinatura" r="Cidade" v={cfg.cidade_assinatura} />
            {res.erro && <p role="alert" className="text-atraso">{res.erro}</p>}
          </div>
          {passo === 3 && <>
            <div className="ob-portas ob-portas-fim" aria-hidden>{Array.from({ length: qtd }, (_, i) => <span key={i} className="ob-porta" style={{ animationDelay: `${i * 40}ms` }}><b>{String(i + 1).padStart(2, "0")}</b><i /></span>)}</div>
            <h1 ref={titulo} tabIndex={-1} className="titulo-tela mt-8 outline-none">Suas {qtd} portas estão prontas.</h1>
            <p className="mt-3 text-[17px] text-tinta2">Agora coloque o primeiro inquilino. Você manda um link no WhatsApp e ele preenche os dados sozinho.</p>
          </>}
        </div>
        <div className="mt-8 flex gap-3">
          {passo === 1 || passo === 2 ? <button type="button" className="btn-ghost !h-14 !w-14 !flex-none !p-0" aria-label="Voltar" onClick={() => ir(passo - 1)}><ArrowLeft /></button> : null}
          {passo === 0 && <button type="button" className="btn-primary !h-14 flex-1 text-[17px]" onClick={() => ir(1)}>Começar<ArrowRight size={18} /></button>}
          {passo === 1 && <button type="button" className="btn-primary !h-14 flex-1 text-[17px]" onClick={avancar1}>Continuar<ArrowRight size={18} /></button>}
          {passo === 2 && <button type="submit" className="btn-primary !h-14 flex-1 text-[17px]" disabled={pend}>{pend ? <Loader2 className="animate-spin" /> : <>Criar minhas portas<ArrowRight size={18} /></>}</button>}
          {passo === 3 && <div className="grid flex-1 gap-2">
            <button type="button" className="btn-primary !h-14 text-[17px]" onClick={() => router.push(res.primeira ? `/kitnets/${res.primeira}` : "/kitnets")}>Convidar o primeiro inquilino</button>
            <button type="button" className="btn-ghost !h-12" onClick={() => router.push("/")}>Ir para o mês</button></div>}
        </div>
      </form>
    </div>
  );
}

function Campo({ n, r, v, req, im, ac, dica }: { n: string; r: string; v: string; req?: boolean; im?: "numeric" | "tel"; ac?: string; dica?: string }) {
  return <label className="block"><span className="label">{r}</span>
    <input className="input mt-1" name={n} defaultValue={v} required={req} inputMode={im} autoComplete={ac} maxLength={200} />
    {dica && <span className="text-meta text-tinta2">{dica}</span>}</label>;
}
