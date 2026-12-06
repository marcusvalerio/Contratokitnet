"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { ITENS, PRINCIPAIS, MAIS } from "./itensNav";
export { ITENS };

const ativo = (p: string, href: string) => (href === "/" ? p === "/" : p.startsWith(href));

export function NavLateral() {
  const p = usePathname();
  return (
    <nav className="space-y-0.5">
      {[...PRINCIPAIS, null, ...MAIS].map((item) => {
        if (!item) return <div key="mais" className="rotulo px-3 pb-2 pt-5">Mais</div>;
        const { href, label, Icon } = item;
        const a = ativo(p, href);
        return (
          <Link key={href} href={href} aria-current={a ? "page" : undefined}
            className={`group relative flex min-h-10 items-center gap-3 rounded-[12px] px-3 text-[14.5px] transition-colors ${a ? "bg-cal font-medium text-tinta" : "text-tinta2 hover:bg-raso hover:text-tinta"}`}>
            {a && <span className="absolute -left-4 top-2 bottom-2 w-[3px] rounded-r bg-tinta" />}
            <Icon size={17} strokeWidth={a ? 2.1 : 1.8} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavInferior() {
  const p = usePathname();
  const maisAtivo = MAIS.some((i) => ativo(p, i.href)) || p.startsWith("/mais");
  const Item = ({ href, label, Icon, a }: { href: string; label: string; Icon: typeof Menu; a: boolean }) => (
    <Link href={href} aria-current={a ? "page" : undefined} className={`relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11.5px] font-medium transition-colors ${a ? "bg-tinta text-white" : "text-tinta2"}`}>
      <Icon size={20} strokeWidth={a ? 2.2 : 1.8} /> {label}
    </Link>
  );
  return (
    <nav className="fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-4 gap-1 rounded-[20px] border border-borda bg-white/90 p-1.5 shadow-[0_10px_30px_-10px_#0003] backdrop-blur md:hidden">
      {PRINCIPAIS.map((i) => <Item key={i.href} {...i} a={ativo(p, i.href)} />)}
      <Item href="/mais" label="Mais" Icon={Menu} a={maisAtivo} />
    </nav>
  );
}
