import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { NavLateral, NavInferior } from "@/components/Nav";
import { Logo } from "@/components/Logo";
import { sair } from "../login/actions";
import { RegistrarSW } from "@/components/RegistrarSW";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario();
  return (
    <div className="min-h-dvh md:flex">
      <RegistrarSW />
      <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col justify-between bg-tinta p-4 text-cal md:flex">
        <div className="space-y-6">
          <Logo claro sub={u.empresa} />
          {u.papel === "super" && <Link href="/admin" className="block rounded-[8px] border border-white/15 px-3 py-2 text-meta text-cal/80 hover:text-cal">Trocar de empresa</Link>}
          <NavLateral />
        </div>
        <div className="space-y-1 text-meta text-cal/70">
          <div className="text-cal">{u.nome}</div>
          <div>{u.papel === "leitor" ? "Acesso só de leitura" : u.papel === "super" ? "Admin geral" : "Administradora"}</div>
          <div className="flex gap-4 pt-2">
            <Link href="/trocar-senha" className="hover:text-cal">Senha</Link>
            <form action={sair}><button className="hover:text-cal">Sair</button></form>
          </div>
        </div>
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-borda bg-white px-4 py-3 pt-[max(.75rem,env(safe-area-inset-top))] md:hidden">
        <Logo tamanho={34} sub={u.empresa} />
        {u.papel === "leitor" && <span className="badge bg-raso text-tinta2">Só leitura</span>}
      </header>
      <main className="entra mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-8">{children}</main>
      <NavInferior />
    </div>
  );
}
