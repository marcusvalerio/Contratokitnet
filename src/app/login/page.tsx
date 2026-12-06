import Link from "next/link";
import { q } from "@/lib/db";
import { FormAuth } from "@/components/FormAuth";
import { Logo } from "@/components/Logo";
import { entrar } from "./actions";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const { volta } = await searchParams;
  const [{ n }] = await q<{ n: number }>("select count(*)::int n from usuarios");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm space-y-6 p-6">
        <Logo tamanho={48} />
        {n === 0 ? (
          <p className="text-sm">Primeiro acesso? <Link className="font-semibold text-tinta underline decoration-coral decoration-2 underline-offset-4 underline" href="/setup">Criar o administrador geral</Link></p>
        ) : (
          <FormAuth action={entrar} botao="Entrar" extra={{ volta: volta ?? "/" }} campos={[
            { name: "email", label: "E-mail", type: "email", autoComplete: "email" },
            { name: "senha", label: "Senha", type: "password", autoComplete: "current-password" },
          ]} />
        )}
      </div>
    </main>
  );
}
