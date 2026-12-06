import { redirect } from "next/navigation";
import { sessao } from "@/lib/auth";
import { FormAuth } from "@/components/FormAuth";
import { Logo } from "@/components/Logo";
import { trocarSenha } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function TrocarSenha() {
  const s = await sessao();
  if (!s) redirect("/login");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm space-y-5 p-6">
        <Logo />
        <div>
          <h1 className="titulo-secao">{s.troca ? "Crie sua senha" : "Trocar senha"}</h1>
          <p className="mt-1 text-tinta2">{s.troca ? `Olá, ${s.nome.split(" ")[0]}. Você entrou com uma senha provisória; escolha uma só sua para continuar.` : "Escolha uma nova senha."}</p>
        </div>
        <FormAuth action={trocarSenha} botao="Salvar senha" campos={[
          { name: "nova", label: "Nova senha (mín. 8)", type: "password", autoComplete: "new-password" },
          { name: "confirma", label: "Repita a senha", type: "password", autoComplete: "new-password" },
        ]} />
      </div>
    </main>
  );
}
