import { exigirUsuario } from "@/lib/auth";
import { NavLateral, NavInferior } from "@/components/Nav";
import { Marca } from "@/components/Marca";
import { sair } from "../login/actions";
import { RegistrarSW } from "@/components/RegistrarSW";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario();
  return (
    <div className="min-h-dvh md:flex">
      <RegistrarSW />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between border-r border-black/5 bg-white p-4 md:flex">
        <div className="space-y-6"><Marca /><NavLateral /></div>
        <div className="space-y-2 text-sm">
          <div className="text-black/60">{u.nome}{u.papel === "leitor" && <span className="badge ml-2 bg-black/5">só leitura</span>}</div>
          <form action={sair}><button className="text-red-700 hover:underline">Sair</button></form>
        </div>
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-black/5 bg-white/95 px-4 py-3 pt-[max(.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
        <Marca />
        {u.papel === "leitor" && <span className="badge bg-black/5">só leitura</span>}
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-8">{children}</main>
      <NavInferior />
    </div>
  );
}
