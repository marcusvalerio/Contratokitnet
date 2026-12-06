import Link from "next/link";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { portasDoMes } from "@/lib/portas";
import { FormKitnet } from "@/components/FormKitnet";
import { Porta, numeroKitnet } from "@/components/Porta";
import { EstadoVazio } from "@/components/EstadoVazio";

export default async function Kitnets() {
  const u = await exigirUsuario();
  const portas = await portasDoMes();
  const vagas = portas.filter((p) => !p.contrato_id).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div><h1 className="titulo-tela">Kitnets</h1><p className="mt-1 text-tinta2">{portas.length - vagas} ocupadas · {vagas} vagas</p></div>
        {podeEditar(u) && <FormKitnet />}
      </div>
      {portas.length === 0 ? <div className="card"><EstadoVazio titulo="Nenhuma kitnet ainda" texto="Cadastre cada porta do prédio com nome ou número e o valor sugerido." /></div> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {portas.map((p) => (
            <Link key={p.id} href={`/kitnets/${p.id}`} className="card flex items-center gap-4 !p-4 transition-colors hover:border-tinta3">
              <div className="w-16 shrink-0"><Porta numero={numeroKitnet(p.nome)} estado={p.estado} detalhe={p.detalhe} tamanho="sm" /></div>
              <div className="min-w-0">
                <div className="font-medium">{p.nome}</div>
                <div className="truncate text-meta text-tinta2">{p.inquilino ?? (p.convite === "recebido" ? "Cadastro para conferir" : p.convite ? "Convite enviado" : "Vaga")}</div>
                <div className="mt-1 text-meta">{p.detalhe}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
