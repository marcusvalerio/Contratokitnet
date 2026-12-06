import type { Metadata } from "next";
import { escopo, escopoConvite, one } from "@/lib/db";
import { hashToken, tokenValido } from "@/lib/convite";
import { dataBR } from "@/lib/format";
import { Simbolo } from "@/components/Logo";
import { FormConvite } from "./FormConvite";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cadastro de inquilino", robots: { index: false, follow: false } };

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return <div className="card space-y-2 text-center"><h1 className="titulo-secao">{titulo}</h1><p className="text-tinta2">{texto}</p></div>;
}

/** Página pública: sem login. Só enxerga a linha do próprio convite (RLS por hash) e não mostra nada de outros inquilinos. */
export default async function Convite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const hash = tokenValido(token) ? hashToken(token) : "";
  const c = hash ? await escopoConvite.run(hash, () => one<{ empresa_id: number; kitnet_id: number; status: string; expira_em: string; vencido: boolean }>(
    "select empresa_id, kitnet_id, status, expira_em::text, expira_em < now() vencido from convites where token_hash=$1", [hash])) : null;
  const info = c ? await escopoConvite.run(hash, () => escopo.run(c.empresa_id, () => one<{ kitnet: string; locadora: string; telefone: string }>(
    "select k.nome kitnet, coalesce(nullif(g.locadora_nome,''),'o locador') locadora, g.locadora_telefone telefone from kitnets k, configuracoes g where k.id=$1 limit 1", [c.kitnet_id]))) : null;
  const zap = info?.telefone ? `https://wa.me/55${info.telefone.replace(/\D/g, "")}` : null;

  return (
    <main className="mx-auto min-h-dvh max-w-lg space-y-5 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3"><Simbolo tamanho={32} /><span className="text-[15px] tracking-[-.02em]"><b className="font-semibold">Gera</b>Kitnet</span></div>
      {!c || !info ? <Aviso titulo="Link não encontrado" texto="Confira se o link foi copiado inteiro ou peça um novo a quem te enviou." />
        : c.status === "recebido" || c.status === "aprovado" ? <Aviso titulo="Cadastro já enviado" texto={`Seus dados já chegaram para ${info.locadora}. Se precisar corrigir algo, fale com quem te enviou o link.`} />
        : c.status !== "aberto" || c.vencido ? (
          <div className="card space-y-3 text-center">
            <h1 className="titulo-secao">Este link venceu</h1>
            <p className="text-tinta2">Por segurança, o link vale 7 dias e só pode ser usado uma vez.</p>
            {zap && <a className="btn-whats w-full" href={zap}>Pedir um novo link</a>}
          </div>
        ) : (
          <>
            <header>
              <div className="rotulo">{info.kitnet} · válido até {dataBR(c.expira_em)}</div>
              <h1 className="titulo-tela mt-2">Seu cadastro</h1>
              <p className="mt-2 text-tinta2">{info.locadora} pediu seus dados para preparar o contrato de aluguel. Leva uns 3 minutos. O que você digitar fica salvo neste celular até enviar.</p>
            </header>
            <FormConvite token={token} locadora={info.locadora} zap={zap} />
          </>
        )}
    </main>
  );
}
