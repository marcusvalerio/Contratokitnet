"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { ITENS } from "./itensNav";
export { ITENS };

const ativo = (p: string, href: string) => (href === "/" ? p === "/" : p.startsWith(href));

export function NavLateral() {
  const p = usePathname();
  return (
    <nav className="space-y-0.5">
      {ITENS.map(({ href, label, Icon }) => {
        const a = ativo(p, href);
        return (
          <Link key={href} href={href} aria-current={a ? "page" : undefined}
            className={`relative flex min-h-11 items-center gap-3 rounded-[8px] px-3 text-[15px] font-semibold transition-colors ${a ? "bg-azul text-white" : "text-cal/75 hover:bg-white/5 hover:text-cal"}`}>
            <Icon size={18} strokeWidth={2.2} /> {label}
            {a && <span className="absolute right-3 h-2 w-2 rounded-full bg-coral" />}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavInferior() {
  const p = usePathname();
  const principais = ITENS.slice(0, 4);
  const maisAtivo = ITENS.slice(4).some((i) => ativo(p, i.href)) || p.startsWith("/mais");
  const Item = ({ href, label, Icon, a }: { href: string; label: string; Icon: typeof Menu; a: boolean }) => (
    <Link href={href} aria-current={a ? "page" : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[12px] font-semibold ${a ? "text-azul" : "text-tinta2"}`}>
      {a && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b bg-coral" />}
      <Icon size={22} strokeWidth={a ? 2.4 : 2} /> {label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-borda bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {principais.map((i) => <Item key={i.href} {...i} a={ativo(p, i.href)} />)}
      <Item href="/mais" label="Mais" Icon={Menu} a={maisAtivo} />
    </nav>
  );
}
