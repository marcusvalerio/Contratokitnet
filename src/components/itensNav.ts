import { CalendarCheck, Receipt, Users, FileText, DoorOpen, BarChart3, Settings, FileCheck2 } from "lucide-react";

/** Quatro lugares (estratégia §3): Mês, Kitnets, Inquilinos e Mais. O resto é tarefa rara. */
export const PRINCIPAIS = [
  { href: "/", label: "Mês", Icon: CalendarCheck },
  { href: "/kitnets", label: "Kitnets", Icon: DoorOpen },
  { href: "/inquilinos", label: "Inquilinos", Icon: Users },
];
export const MAIS = [
  { href: "/cobrancas", label: "Histórico de cobranças", Icon: Receipt },
  { href: "/contratos", label: "Contratos", Icon: FileText },
  { href: "/comprovantes", label: "Comprovantes", Icon: FileCheck2 },
  { href: "/relatorios", label: "Relatórios", Icon: BarChart3 },
  { href: "/configuracoes", label: "Ajustes", Icon: Settings },
];
export const ITENS = [...PRINCIPAIS, ...MAIS];
