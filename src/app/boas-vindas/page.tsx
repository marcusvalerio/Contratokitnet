import { redirect } from "next/navigation";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { getConfig } from "@/lib/dados";
import { one } from "@/lib/db";
import { Onboarding } from "./Onboarding";
import { Abertura } from "@/components/Abertura";

export const dynamic = "force-dynamic";
export const metadata = { title: "Boas-vindas · GeraKitnet" };

export default async function BoasVindas() {
  const u = await exigirUsuario();
  if (!podeEditar(u) || !u.empresa_id) redirect("/");
  const tem = await one("select 1 from kitnets limit 1");
  if (tem) redirect("/");
  const c = await getConfig();
  return <><Abertura /><Onboarding primeiroNome={u.nome.split(" ")[0]} cfg={{ locadora_nome: c.locadora_nome || u.nome, locadora_cpf: c.locadora_cpf ?? "", locadora_telefone: c.locadora_telefone ?? "",
    chave_pix: c.chave_pix ?? "", endereco_imovel: c.endereco_imovel ?? "", cidade_assinatura: c.cidade_assinatura ?? "" }} /></>;
}
