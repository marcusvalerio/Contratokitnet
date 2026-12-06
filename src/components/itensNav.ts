import { LayoutDashboard, Receipt, Users, FileText, DoorOpen, BarChart3, Settings, Menu, FileCheck2 } from "lucide-react";

export const ITENS = [
  { href: "/", label: "Painel", Icon: LayoutDashboard },
  { href: "/cobrancas", label: "Cobranças", Icon: Receipt },
  { href: "/inquilinos", label: "Inquilinos", Icon: Users },
  { href: "/kitnets", label: "Kitnets", Icon: DoorOpen },
  { href: "/contratos", label: "Contratos", Icon: FileText },
  { href: "/comprovantes", label: "Comprovantes", Icon: FileCheck2 },
  { href: "/relatorios", label: "Relatórios", Icon: BarChart3 },
  { href: "/configuracoes", label: "Ajustes", Icon: Settings },
];

