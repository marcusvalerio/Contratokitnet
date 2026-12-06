"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { enviarCadastro, type ResConvite } from "./actions";
import { mascCPF, mascTel } from "@/lib/format";
import { cpfValido } from "@/lib/convite-cliente";

const CAMPOS: { n: string; l: string; obr?: boolean; ajuda?: string; props?: React.InputHTMLAttributes<HTMLInputElement>; m?: (v: string) => string }[] = [
  { n: "nome", l: "Nome completo", obr: true, props: { autoComplete: "name" } },
  { n: "cpf", l: "CPF", obr: true, props: { inputMode: "numeric", autoComplete: "off", placeholder: "000.000.000-00" }, m: mascCPF },
  { n: "rg", l: "RG", props: { autoComplete: "off" } },
  { n: "telefone", l: "WhatsApp com DDD", obr: true, props: { type: "tel", inputMode: "tel", autoComplete: "tel-national", placeholder: "(21) 90000-0000" }, m: mascTel },
  { n: "email", l: "E-mail", ajuda: "Para receber o contrato e assinar pelo celular.", props: { type: "email", inputMode: "email", autoComplete: "email" } },
  { n: "nome_pix", l: "Nome de quem vai pagar o Pix", ajuda: "Só se não for você. Ajuda a identificar seu pagamento no banco." },
  { n: "contato_parente", l: "Contato de emergência", ajuda: "Nome e telefone de um parente ou amigo." },
  { n: "endereco_anterior", l: "Onde você mora hoje", props: { autoComplete: "street-address" } },
  { n: "profissao", l: "Profissão", props: { autoComplete: "organization-title" } },
];

export function FormConvite({ token, locadora, zap }: { token: string; locadora: string; zap: string | null }) {
  const chave = `gk-convite-${token.slice(0, 10)}`;
  const [estado, enviar, pend] = useActionState<ResConvite | undefined, FormData>(enviarCadastro.bind(null, token), undefined);
  const [erros, setErros] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => { // rascunho: volta onde parou se fechar o WhatsApp
    const salvo = JSON.parse(localStorage.getItem(chave) ?? "{}");
    for (const [k, v] of Object.entries(salvo)) { const el = form.current?.elements.namedItem(k) as HTMLInputElement | null; if (el && el.type !== "checkbox") el.value = String(v); }
  }, [chave]);
  useEffect(() => {
    if (estado?.ok) localStorage.removeItem(chave);
    if (estado?.campo) { setErros({ [estado.campo]: estado.erro ?? "" }); (form.current?.elements.namedItem(estado.campo) as HTMLElement | null)?.focus(); }
  }, [estado, chave]);
  const guardar = () => { const fd = new FormData(form.current!); fd.delete("aceite"); fd.delete("site"); localStorage.setItem(chave, JSON.stringify(Object.fromEntries(fd))); };

  if (estado?.ok) return (
    <div className="card entra-vazio space-y-4 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-tinta text-coral"><Check size={28} strokeWidth={3} /></div>
      <h2 className="titulo-tela">Pronto{estado.nome ? `, ${estado.nome}` : ""}.</h2>
      <p className="text-tinta2">Seu cadastro chegou para {locadora}. Agora é só aguardar o contato com o contrato.</p>
      {zap && <a className="btn-whats w-full" href={zap}><MessageCircle size={18} />Voltar ao WhatsApp</a>}
    </div>
  );

  return (
    <form ref={form} action={enviar} onInput={guardar} className="space-y-4" noValidate>
      <div className="card space-y-4">
        {CAMPOS.map((c) => (
          <div key={c.n}>
            <label htmlFor={c.n} className="label">{c.l}{c.obr ? "" : " (opcional)"}</label>
            <input id={c.n} name={c.n} className={`input ${erros[c.n] ? "!border-atraso-forte" : ""}`} required={c.obr} aria-invalid={!!erros[c.n]} aria-describedby={`${c.n}-a`} {...c.props}
              onInput={c.m ? (e) => { e.currentTarget.value = c.m!(e.currentTarget.value); } : undefined}
              onBlur={c.n === "cpf" ? (e) => setErros((x) => ({ ...x, cpf: e.currentTarget.value && !cpfValido(e.currentTarget.value) ? "Confere os números do CPF." : "" })) : undefined} />
            <p id={`${c.n}-a`} className={`mt-1 text-meta ${erros[c.n] ? "text-atraso" : "text-tinta2"}`}>{erros[c.n] || c.ajuda}</p>
          </div>
        ))}
        <input name="site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      </div>
      <div className="card space-y-2">
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" name="aceite" value="sim" className="mt-1 h-5 w-5 shrink-0 accent-tinta" />
          <span>Concordo que {locadora} use estes dados só para o contrato de aluguel e as cobranças dele.</span>
        </label>
        <details className="text-meta text-tinta2"><summary className="min-h-11 cursor-pointer py-3 underline underline-offset-4">Como meus dados são usados</summary>
          <p>Os dados ficam guardados no sistema de gestão do locador e não são compartilhados com terceiros. Se o cadastro não for aprovado, eles são apagados. Você pode pedir a correção ou a exclusão a qualquer momento falando com o locador (Lei 13.709/2018, LGPD).</p>
        </details>
        {erros.aceite && <p className="text-meta text-atraso">{erros.aceite}</p>}
      </div>
      {estado?.erro && !estado.campo && <p role="alert" className="rounded-[12px] bg-atraso-bg p-3 text-atraso">{estado.erro}</p>}
      <button className="btn-primary h-14 w-full text-[16px]" disabled={pend}>{pend ? "Enviando…" : "Enviar cadastro"}</button>
    </form>
  );
}
