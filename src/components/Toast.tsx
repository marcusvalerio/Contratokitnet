"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Check, AlertTriangle, X } from "lucide-react";

type Acao = { rotulo: string; fn: () => void | Promise<void> };
type Item = { id: number; texto: string; tipo: "ok" | "erro" | "pergunta"; acao?: Acao; dur: number };
const Ctx = createContext<(t: Omit<Item, "id" | "dur"> & { dur?: number }) => void>(() => {});

/** Aviso na base da tela, no lugar de alert/confirm. Fica 6 s; o "Desfazer" é função, então aparece mesmo com movimento reduzido. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [itens, setItens] = useState<Item[]>([]);
  const seq = useRef(0);
  const tirar = useCallback((id: number) => setItens((l) => l.filter((i) => i.id !== id)), []);
  const push = useCallback((t: Omit<Item, "id" | "dur"> & { dur?: number }) => {
    const id = ++seq.current;
    setItens((l) => [...l.slice(-2), { ...t, id, dur: t.dur ?? 6000 }]);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 md:bottom-6" aria-live="polite">
        {itens.map((i) => <Toast key={i.id} item={i} fechar={() => tirar(i.id)} />)}
      </div>
    </Ctx.Provider>
  );
}

function Toast({ item, fechar }: { item: Item; fechar: () => void }) {
  useEffect(() => { const t = setTimeout(fechar, item.dur); return () => clearTimeout(t); }, [item.dur, fechar]);
  const Icone = item.tipo === "erro" ? AlertTriangle : Check;
  return (
    <div role={item.tipo === "erro" ? "alert" : "status"} className="toast pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[16px] bg-tinta py-2 pl-4 pr-2 text-[15px] text-white shadow-[0_16px_40px_-16px_#0008]">
      {item.tipo !== "pergunta" && <Icone size={18} className={item.tipo === "erro" ? "text-[#ff8a7a]" : "text-coral"} strokeWidth={2.5} />}
      <span className="min-w-0 flex-1 py-2">{item.texto}</span>
      {item.acao && <button className="min-h-11 rounded-[10px] px-3 font-semibold text-coral hover:bg-white/10" onClick={async () => { fechar(); await item.acao!.fn(); }}>{item.acao.rotulo}</button>}
      <button aria-label="Fechar aviso" className="grid h-11 w-11 place-items-center rounded-[10px] text-white/60 hover:bg-white/10" onClick={fechar}><X size={16} /></button>
    </div>
  );
}

export const useToast = () => useContext(Ctx);
