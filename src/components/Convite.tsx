"use client";
import { useState, useTransition } from "react";
import { Link2, Copy, MessageCircle, Loader2 } from "lucide-react";
import { criarConvite } from "@/app/(app)/actions";
import { useToast } from "./Toast";

/** Gera o link (só aparece uma vez: o banco guarda apenas o hash) e manda no WhatsApp. */
export function GerarConvite({ kitnetId, kitnet, temAberto }: { kitnetId: number; kitnet: string; temAberto: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [pend, iniciar] = useTransition();
  const toast = useToast();
  const gerar = () => iniciar(async () => {
    try { const { token } = await criarConvite(kitnetId); setUrl(`${location.origin}/convite/${token}`); }
    catch (e) { toast({ tipo: "erro", texto: (e as Error).message }); }
  });
  if (!url) return (
    <div className="space-y-2">
      <button className="btn-primary w-full sm:w-auto" onClick={gerar} disabled={pend}>{pend ? <Loader2 size={18} className="animate-spin" /> : <Link2 size={18} />}{temAberto ? "Gerar novo link" : "Convidar inquilino"}</button>
      <p className="text-meta text-tinta2">{temAberto ? "Um link já foi enviado. Gerar outro cancela o anterior." : "O inquilino preenche os próprios dados pelo celular. Você só confere."}</p>
    </div>
  );
  const msg = `Olá! Para alugar a ${kitnet}, preencha seu cadastro neste link (vale por 7 dias): ${url}`;
  return (
    <div className="space-y-3 rounded-[16px] bg-cal p-4">
      <div className="rotulo">Link pronto · vale 7 dias, uso único</div>
      <div className="mono break-all text-[13px]">{url}</div>
      <div className="flex flex-wrap gap-2">
        <a className="btn-whats flex-1" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />Mandar no WhatsApp</a>
        <button className="btn-ghost" onClick={async () => { await navigator.clipboard.writeText(url); toast({ tipo: "ok", texto: "Link copiado", dur: 2500 }); }}><Copy size={16} />Copiar</button>
      </div>
      <p className="text-meta text-tinta2">Por segurança, este link não aparece de novo depois que você sair desta tela.</p>
    </div>
  );
}
