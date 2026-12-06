"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Receipt, Users, FileText, Home, BarChart3, Settings, Menu } from "lucide-react";

export const ITENS = [
  { href: "/", label: "Painel", Icon: LayoutDashboard },
  { href: "/cobrancas", label: "Cobranças", Icon: Receipt },
  { href: "/inquilinos", label: "Inquilinos", Icon: Users },
  { href: "/contratos", label: "Contratos", Icon: FileText },
  { href: "/kitnets", label: "Kitnets", Icon: Home },
  { href: "/relatorios", label: "Relatórios", Icon: BarChart3 },
  { href: "/configuracoes", label: "Ajustes", Icon: Settings },
];

const ativo = (p: string, href: string) => (href === "/" ? p === "/" : p.startsWith(href));

export function NavLateral() {
  const p = usePathname();
  return (
    <nav className="space-y-1">
      {ITENS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${ativo(p, href) ? "bg-verde-600 text-white" : "text-black/70 hover:bg-verde-50"}`}>
          <Icon size={18} /> {label}
        </Link>
      ))}
    </nav>
  );
}

export function NavInferior() {
  const p = usePathname();
  const principais = ITENS.slice(0, 4);
  const maisAtivo = ITENS.slice(4).some((i) => ativo(p, i.href)) || p.startsWith("/mais");
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {principais.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${ativo(p, href) ? "text-verde-600 font-semibold" : "text-black/50"}`}>
          <Icon size={22} /> {label}
        </Link>
      ))}
      <Link href="/mais" className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${maisAtivo ? "text-verde-600 font-semibold" : "text-black/50"}`}>
        <Menu size={22} /> Mais
      </Link>
    </nav>
  );
}
