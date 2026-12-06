import Link from "next/link";
import { ITENS } from "@/components/Nav";
import { sair } from "../../login/actions";
import { exigirUsuario } from "@/lib/auth";

export default async function Mais() {
  const u = await exigirUsuario();
  return (
    <div className="space-y-4">
      <h1 className="h1">Mais</h1>
      <div className="card divide-y divide-black/5 p-0">
        {ITENS.slice(4).map(({ href, label }) => (
          <Link key={href} href={href} className="block px-4 py-3.5 font-medium">{label}</Link>
        ))}
      </div>
      <div className="card flex items-center justify-between">
        <span className="text-sm text-black/60">Conectado como {u.nome}</span>
        <form action={sair}><button className="btn-danger">Sair</button></form>
      </div>
    </div>
  );
}
