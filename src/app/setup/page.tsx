import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { FormAuth } from "@/components/FormAuth";
import { Logo } from "@/components/Logo";
import { criarPrimeiraAdmin } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function Setup() {
  const [{ n }] = await q<{ n: number }>("select count(*)::int n from usuarios");
  if (n > 0) redirect("/login");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm space-y-6 p-6">
        <Logo tamanho={48} />
        <p className="text-sm text-black/60">Crie o administrador geral. Ele cadastra as empresas e os acessos de cada uma.</p>
        <FormAuth action={criarPrimeiraAdmin} botao="Criar conta" campos={[
          { name: "nome", label: "Nome" },
          { name: "email", label: "E-mail", type: "email", autoComplete: "email" },
          { name: "senha", label: "Senha (mín. 8)", type: "password", autoComplete: "new-password" },
        ]} />
      </div>
    </main>
  );
}
