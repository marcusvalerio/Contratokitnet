import Link from "next/link";
import { LogOut, KeyRound, Building2 } from "lucide-react";
import { exigirUsuario } from "@/lib/auth";
import { NavLateral, NavInferior } from "@/components/Nav";
import { Logo } from "@/components/Logo";
import { sair } from "../login/actions";
import { RegistrarSW } from "@/components/RegistrarSW";
import { ToastProvider } from "@/components/Toast";
import { Abertura } from "@/components/Abertura";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario();
  const iniciais = u.nome.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  return (
    <ToastProvider>
    <div className="min-h-dvh md:flex md:gap-3 md:p-3">
      <RegistrarSW />
      <Abertura />
      <aside className="sticky top-3 hidden h-[calc(100dvh-24px)] w-[248px] shrink-0 flex-col rounded-[22px] border border-borda bg-white p-4 md:flex">
        <div className="mb-6 flex items-center gap-2 rounded-[14px] border border-borda p-2.5"><Logo tamanho={34} sub={u.empresa} /></div>
                <NavLateral />
        <div className="mt-auto space-y-1">
          {u.papel === "super" && <Link href="/admin" className="flex min-h-10 items-center gap-3 rounded-[12px] px-3 text-[14.5px] text-tinta2 hover:bg-raso"><Building2 size={17} strokeWidth={1.8} />Trocar de empresa</Link>}
          <div className="flex items-center gap-3 rounded-[14px] bg-cal p-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tinta text-[12px] font-medium text-white">{iniciais}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[14px] font-medium">{u.nome}</div>
              <div className="truncate text-[12px] text-tinta3">{u.papel === "leitor" ? "Só leitura" : u.papel === "super" ? "Admin geral" : "Administradora"}</div>
            </div>
            <Link href="/trocar-senha" title="Trocar senha" className="grid h-8 w-8 place-items-center rounded-lg text-tinta2 hover:bg-white"><KeyRound size={16} /></Link>
            <form action={sair}><button title="Sair" className="grid h-8 w-8 place-items-center rounded-lg text-tinta2 hover:bg-white"><LogOut size={16} /></button></form>
          </div>
        </div>
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between bg-cal/85 px-4 py-3 pt-[max(.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
        <Logo tamanho={32} sub={u.empresa} />
        <span className="grid h-9 w-9 place-items-center rounded-full bg-tinta text-[12px] font-medium text-white">{iniciais}</span>
      </header>
      <main className="entra mx-auto w-full max-w-[1320px] flex-1 px-4 pb-32 pt-2 md:px-6 md:py-5">{children}</main>
      <NavInferior />
    </div>
    </ToastProvider>
  );
}
