import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { FormAuth } from "@/components/FormAuth";
import { Marca } from "@/components/Marca";
import { criarPrimeiraAdmin } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function Setup() {
  const [{ n }] = await q<{ n: number }>("select count(*)::int n from usuarios");
  if (n > 0) redirect("/login");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm space-y-6 p-6">
        <Marca grande />
        <p className="text-sm text-black/60">Crie a conta da administradora. Ela poderá cadastrar outros acessos (só leitura) depois.</p>
        <FormAuth action={criarPrimeiraAdmin} botao="Criar conta" campos={[
          { name: "nome", label: "Nome" },
          { name: "email", label: "E-mail", type: "email", autoComplete: "email" },
          { name: "senha", label: "Senha (mín. 6)", type: "password", autoComplete: "new-password" },
        ]} />
      </div>
    </main>
  );
}
