import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { MAIS } from "@/components/itensNav";
import { sair } from "../../login/actions";
import { exigirUsuario } from "@/lib/auth";

export default async function Mais() {
  const u = await exigirUsuario();
  return (
    <div className="space-y-5">
      <h1 className="titulo-tela">Mais</h1>
      <div className="divide-y divide-linha rounded-[20px] border border-borda bg-white">
        {MAIS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="flex min-h-14 items-center gap-3 px-4 font-medium">
            <Icon size={20} className="text-tinta2" /> <span className="flex-1">{label}</span> <ChevronRight size={18} className="text-tinta2" />
          </Link>
        ))}
        {u.papel === "super" && <Link href="/admin" className="flex min-h-14 items-center gap-3 px-4 font-medium"><span className="flex-1">Trocar de empresa</span><ChevronRight size={18} className="text-tinta2" /></Link>}
        <Link href="/trocar-senha" className="flex min-h-14 items-center gap-3 px-4 font-medium"><span className="flex-1">Trocar senha</span><ChevronRight size={18} className="text-tinta2" /></Link>
      </div>
      <div className="flex items-center justify-between rounded-[20px] border border-borda bg-white p-4">
        <span className="text-tinta2">{u.nome} · {u.empresa}</span>
        <form action={sair}><button className="btn-ghost">Sair</button></form>
      </div>
    </div>
  );
}
