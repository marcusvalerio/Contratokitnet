"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Banknote, QrCode, X } from "lucide-react";
import { darBaixa, estornarPagamento } from "@/app/(app)/actions";
import { useToast } from "./Toast";
import { brl } from "@/lib/format";

/** Baixa em 2 toques: Recebi → Pix ou Dinheiro, com o saldo cheio e a data de hoje. "Outro valor ou data" é secundário. */
export function BotaoRecebi({ c }: { c: { id: number; inquilino: string; kitnet: string; saldo: number; nomePix?: string | null; reciboHref?: string } }) {
  const ref = useRef<HTMLDialogElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const [outro, setOutro] = useState(false);
  const [pend, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const toast = useToast();
  // veio da notificação "Já foi pago?": abre a folha direto
  useEffect(() => { const u = new URL(location.href); if (u.searchParams.get("receber") === String(c.id)) { ref.current?.showModal(); u.searchParams.delete("receber"); history.replaceState(null, "", u.pathname + u.search); } }, [c.id]);
  useEffect(() => { const d = ref.current; const f = () => { setOutro(false); setErro(null); }; d?.addEventListener("close", f); return () => d?.removeEventListener("close", f); }, []);

  const receber = (forma: string) => {
    const f = ref.current?.querySelector("form") as HTMLFormElement | null;
    const valor = outro ? Number(String(f?.valor.value ?? "").replace(/\./g, "").replace(",", ".")) : null;
    const data = outro ? String(f?.data.value ?? "") : null;
    iniciar(async () => {
      const r = await darBaixa({ id: c.id, forma, valor, data });
      if (r.erro) { setErro(r.erro); return; }
      navigator.vibrate?.(10);
      ref.current?.close();
      botao.current?.closest("[data-linha]")?.classList.add(r.quitou ? "linha-sai" : "linha-pisca");
      toast({ tipo: "ok", texto: r.quitou ? `Recebido · ${c.kitnet}` : `Parcial registrado · faltam ${brl(r.restante ?? 0)}`,
        acao: { rotulo: "Desfazer", fn: async () => { await estornarPagamento(r.pagamentoId!); toast({ tipo: "ok", texto: "Baixa desfeita", dur: 3000 }); } } });
    });
  };

  return (
    <>
      <button ref={botao} className="btn-recebi" onClick={() => ref.current?.showModal()}><Check size={18} strokeWidth={3} /> Recebi</button>
      <dialog ref={ref} className="folha" aria-labelledby={`fb-${c.id}`} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <form method="dialog" className="space-y-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onSubmit={(e) => e.preventDefault()}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="rotulo">{c.kitnet}</div>
              <h2 id={`fb-${c.id}`} className="titulo-secao mt-1">Receber de {c.inquilino}</h2>
              {c.nomePix && <p className="text-meta text-tinta2">No Pix aparece como <b className="font-medium text-tinta">{c.nomePix}</b></p>}
            </div>
            <button type="button" aria-label="Fechar" className="grid h-11 w-11 place-items-center rounded-[12px] text-tinta2 hover:bg-raso" onClick={() => ref.current?.close()}><X size={18} /></button>
          </div>
          <div className="mono text-[40px] font-medium leading-none tracking-[-.04em]">{brl(c.saldo)}</div>
          {outro && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="label">Valor recebido</span><input className="input" name="valor" inputMode="decimal" defaultValue={c.saldo.toFixed(2).replace(".", ",")} /></label>
              <label className="block"><span className="label">Data</span><input className="input" type="date" name="data" defaultValue={new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })} /></label>
            </div>
          )}
          {erro && <p role="alert" className="rounded-[12px] bg-atraso-bg p-3 text-[14px] text-atraso">{erro}</p>}
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={pend} className="btn-recebi h-16 text-[17px]" onClick={() => receber("Pix")}><QrCode size={20} /> Pix</button>
            <button type="button" disabled={pend} className="btn-recebi h-16 text-[17px]" onClick={() => receber("Dinheiro")}><Banknote size={20} /> Dinheiro</button>
          </div>
          {!outro && <button type="button" className="mx-auto block min-h-11 text-[14px] text-tinta2 underline underline-offset-4" onClick={() => setOutro(true)}>Outro valor ou outra data</button>}
        </form>
      </dialog>
    </>
  );
}
