"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, PenLine, RefreshCw } from "lucide-react";
import type { DadosContrato, DadosRecibo } from "@/lib/pdf";
const pdf = () => import("@/lib/pdf"); // jsPDF só carrega quando precisa

export function AcoesContrato({ id, dados, admin, autentique, temEmail }: {
  id: number; dados: DadosContrato; admin: boolean; temEmail: boolean;
  autentique: { ativo: boolean; status: string | null; link: string | null };
}) {
  const r = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const baixar = async () => { const { contratoPDF, nomeArquivo } = await pdf(); contratoPDF(dados).save(nomeArquivo("Contrato", dados.inquilino.nome, dados.data_inicio)); };

  async function enviar(via: "email" | "whatsapp") {
    if (!confirm(`Enviar o contrato para assinatura por ${via === "email" ? "e-mail" : "WhatsApp"}?`)) return;
    setOcupado(true); setMsg(null);
    const { contratoPDF } = await pdf();
    const fd = new FormData();
    fd.append("pdf", contratoPDF(dados).output("blob"), "contrato.pdf");
    fd.append("via", via);
    const res = await fetch(`/api/contratos/${id}/autentique`, { method: "POST", body: fd });
    const j = await res.json();
    setOcupado(false);
    setMsg(res.ok ? "Enviado! O inquilino vai receber o link para assinar." : "❌ " + j.erro);
    r.refresh();
  }
  async function atualizar() {
    setOcupado(true);
    const res = await fetch(`/api/contratos/${id}/autentique`);
    const j = await res.json();
    setOcupado(false);
    setMsg(res.ok ? `Status: ${j.status}` : "❌ " + j.erro);
    r.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={baixar}><Download size={16} /> Baixar PDF</button>
        {admin && autentique.ativo && !autentique.status && (
          <>
            <button className="btn-primary" disabled={ocupado} onClick={() => enviar("whatsapp")}><PenLine size={16} /> Assinar via WhatsApp</button>
            {temEmail && <button className="btn-ghost" disabled={ocupado} onClick={() => enviar("email")}>Assinar via e-mail</button>}
          </>
        )}
        {autentique.status && <button className="btn-ghost" disabled={ocupado} onClick={atualizar}><RefreshCw size={16} /> Atualizar assinatura</button>}
      </div>
      {!autentique.ativo && admin && <p className="text-xs text-tinta2">Assinatura digital: configure o token da Autentique para enviar direto daqui.</p>}
      {autentique.link && autentique.status !== "assinado" && <p className="text-sm">Link de assinatura: <a className="text-tinta underline decoration-coral decoration-2 underline-offset-4 underline" href={autentique.link} target="_blank">{autentique.link}</a></p>}
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  );
}

export function BotaoRecibo({ dados }: { dados: DadosRecibo }) {
  return <button className="btn-ghost" onClick={async () => { const { reciboPDF, nomeArquivo } = await pdf(); reciboPDF(dados).save(nomeArquivo("Comprovante", dados.inquilino, dados.data)); }}><Download size={16} /> Comprovante</button>;
}
