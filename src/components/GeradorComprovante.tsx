"use client";
import { useMemo, useState, useTransition } from "react";
import { Download, MessageCircle } from "lucide-react";
import { TIPOS, tipoPorId, type DadosComp } from "@/lib/comprovantes";
import { registrarComprovante } from "@/app/(app)/actions";
import { Campo } from "./FormAcao";
import { soDigitos } from "@/lib/format";

type Inq = { id: number; nome: string; cpf: string | null; telefone: string; kitnet: string | null; data_inicio: string | null; data_saida: string | null; valor: string | null };
type Base = { locadora: string; locadora_cpf: string; endereco: string; cidade: string };

export function GeradorComprovante({ inquilinos, base, hoje, mesAtual }: { inquilinos: Inq[]; base: Base; hoje: string; mesAtual: string }) {
  const [tipo, setTipo] = useState("aluguel");
  const [inqId, setInqId] = useState<number | "">("");
  const [f, setF] = useState({ valor: "", referente: "", forma: "Pix", obs: "", data: hoje, data_inicio: "", data_saida: hoje, descontos: "", assina: false });
  const [msg, setMsg] = useState<string | null>(null);
  const [pend, iniciar] = useTransition();
  const t = tipoPorId(tipo);
  const inq = inquilinos.find((i) => i.id === inqId);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const num = (s: string) => Number(s.replace(/\./g, "").replace(",", ".")) || 0;

  function escolherInq(id: string) {
    const i = inquilinos.find((x) => x.id === Number(id));
    setInqId(i ? i.id : "");
    if (i) setF((o) => ({ ...o, valor: o.valor || (i.valor ? Number(i.valor).toFixed(2).replace(".", ",") : ""), referente: o.referente || (tipo === "aluguel" ? mesAtual : ""), data_inicio: i.data_inicio ?? "", data_saida: i.data_saida ?? o.data_saida }));
  }

  const dados: DadosComp = useMemo(() => ({ ...base, inquilino: inq?.nome ?? "", cpf: inq?.cpf ?? "", kitnet: inq?.kitnet ?? "", valor: num(f.valor), data: f.data, referente: f.referente, forma: f.forma, obs: f.obs, data_inicio: f.data_inicio, data_saida: f.data_saida, descontos: num(f.descontos) }), [base, inq, f]);
  const texto = inq ? t.texto(dados) : "Escolha o inquilino para ver o texto do documento.";
  const precisaValor = t.campos.includes("valor");

  function gerar() {
    if (!inq) return setMsg("Escolha o inquilino.");
    if (precisaValor && !dados.valor) return setMsg("Informe o valor.");
    setMsg(null);
    iniciar(async () => {
      const { numero } = await registrarComprovante({ tipo, inquilino_id: inq.id, valor: precisaValor ? dados.valor : null, data: f.data, dados: { ...dados, texto, titulo: t.titulo, assina: f.assina } });
      const { documentoPDF } = await import("@/lib/pdf");
      documentoPDF(t.titulo, texto, numero, { locadora: base.locadora, locadora_cpf: base.locadora_cpf, cidade: base.cidade, data: f.data, inquilino: inq.nome, obs: tipo === "devolucao" ? "" : f.obs, assinaInquilino: f.assina || tipo === "devolucao" || tipo === "chaves" })
        .save(`${t.nome.replace(/ /g, "_")}_${inq.nome.split(" ")[0]}_${String(numero).padStart(4, "0")}.pdf`);
      setMsg(`Documento Nº ${String(numero).padStart(4, "0")} gerado e salvo no histórico.`);
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <section className="card space-y-3">
          <h2 className="titulo-secao">Tipo de documento</h2>
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
            {TIPOS.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={x.id === tipo} onClick={() => setTipo(x.id)}
                className={`rounded-[8px] border p-3 text-left transition-colors ${x.id === tipo ? "border-2 border-tinta bg-aco-claro" : "border-borda bg-white hover:bg-raso"}`}>
                <div className="font-semibold">{x.nome}</div>
                <div className="text-meta text-tinta2">{x.resumo}</div>
              </button>
            ))}
          </div>
        </section>
        <section className="card space-y-4">
          <h2 className="titulo-secao">Dados</h2>
          <Campo label="Inquilino">
            <select className="input" value={inqId} onChange={(e) => escolherInq(e.target.value)}>
              <option value="">Selecione…</option>
              {inquilinos.map((i) => <option key={i.id} value={i.id}>{i.nome}{i.kitnet ? ` · ${i.kitnet}` : ""}</option>)}
            </select>
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            {precisaValor && <Campo label={tipo === "devolucao" ? "Valor devolvido (R$)" : "Valor (R$)"}><input className="input tabular" inputMode="decimal" value={f.valor} onChange={set("valor")} placeholder="0,00" /></Campo>}
            {t.campos.includes("descontos") && <Campo label="Descontos (R$)"><input className="input tabular" inputMode="decimal" value={f.descontos} onChange={set("descontos")} placeholder="0,00" /></Campo>}
            {t.campos.includes("referente") && <Campo label={tipo === "aluguel" ? "Mês de referência" : tipo === "quitacao" ? "Quitado até (opcional)" : "Referente a"}><input className="input" value={f.referente} onChange={set("referente")} placeholder={tipo === "aluguel" ? mesAtual : tipo === "avulso" ? "conserto do chuveiro" : ""} /></Campo>}
            {t.campos.includes("forma") && <Campo label="Forma de pagamento"><select className="input" value={f.forma} onChange={set("forma")}>{["Pix", "Dinheiro", "Transferência", "Depósito", "Cartão"].map((x) => <option key={x}>{x}</option>)}</select></Campo>}
            {t.campos.includes("data_inicio") && <Campo label="Mora desde"><input className="input" type="date" value={f.data_inicio} onChange={set("data_inicio")} /></Campo>}
            {t.campos.includes("data_saida") && <Campo label="Data da entrega"><input className="input" type="date" value={f.data_saida} onChange={set("data_saida")} /></Campo>}
            <Campo label="Data do documento"><input className="input" type="date" value={f.data} onChange={set("data")} /></Campo>
          </div>
          <Campo label={tipo === "devolucao" ? "Motivo dos descontos" : "Observação (opcional)"}><input className="input" value={f.obs} onChange={set("obs")} /></Campo>
          {!["devolucao", "chaves"].includes(tipo) && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-tinta" checked={f.assina} onChange={set("assina")} /> Incluir linha de assinatura do inquilino</label>}
        </section>
      </div>
      <section className="space-y-3 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-[10px] border border-borda bg-white p-6 shadow-[0_8px_24px_rgba(22,23,27,.06)]">
          <div className="flex items-baseline justify-between border-t-2 border-tinta pt-3">
            <div className="titulo-secao">{t.titulo}</div><div className="mono text-tinta2">Nº ----</div>
          </div>
          <div className="mt-1 text-meta text-tinta2">{base.locadora}</div>
          <p className="mt-5 leading-7">{texto}</p>
          {f.obs && tipo !== "devolucao" && <p className="mt-3 text-meta text-tinta2">Observação: {f.obs}</p>}
          <p className="mt-6">{base.cidade}, {f.data.split("-").reverse().join("/")}.</p>
        </div>
        <button className="btn-primary w-full" disabled={pend} onClick={gerar}><Download size={18} /> {pend ? "Gerando…" : "Gerar PDF"}</button>
        {inq && <a className="btn-whats w-full" target="_blank" rel="noopener noreferrer" href={`https://wa.me/55${soDigitos(inq.telefone)}?text=${encodeURIComponent(`Olá ${inq.nome.split(" ")[0]}! Segue o seu ${t.nome.toLowerCase()}. ${texto}`)}`}><MessageCircle size={18} /> Mandar o texto no WhatsApp</a>}
        {msg && <p className="rounded-[8px] bg-raso p-3 text-meta" role="status">{msg}</p>}
      </section>
    </div>
  );
}

export function BaixarDeNovo({ c, base }: { c: { numero: number; data: string; dados: Record<string, unknown> }; base: Base }) {
  const d = c.dados as { texto: string; titulo: string; inquilino: string; obs?: string; assina?: boolean };
  return (
    <button className="btn-ghost" onClick={async () => {
      const { documentoPDF } = await import("@/lib/pdf");
      documentoPDF(d.titulo, d.texto, c.numero, { locadora: base.locadora, locadora_cpf: base.locadora_cpf, cidade: base.cidade, data: c.data, inquilino: d.inquilino, obs: d.obs, assinaInquilino: d.assina }).save(`Documento_${String(c.numero).padStart(4, "0")}.pdf`);
    }}><Download size={16} /> PDF</button>
  );
}
