import { Check, AlertTriangle, Clock, Minus, Mail, CircleDashed } from "lucide-react";

/** A porta é o componente central: a marca e o estado da kitnet no mês. Cada estado tem forma, ícone e texto, nunca só cor. */
export type EstadoPorta = "paga" | "parcial" | "vence" | "atrasada" | "vaga" | "convite";
const INFO: Record<EstadoPorta, { rotulo: string; Icone: typeof Check }> = {
  paga: { rotulo: "Paga", Icone: Check },
  parcial: { rotulo: "Parcial", Icone: Minus },
  vence: { rotulo: "A vencer", Icone: Clock },
  atrasada: { rotulo: "Atrasada", Icone: AlertTriangle },
  vaga: { rotulo: "Vaga", Icone: CircleDashed },
  convite: { rotulo: "Convite", Icone: Mail },
};

export function Porta({ numero, estado, detalhe, tamanho = "md" }: { numero: string; estado: EstadoPorta; detalhe?: string; tamanho?: "sm" | "md" }) {
  const { rotulo, Icone } = INFO[estado];
  return (
    <div className={`porta porta-${estado} porta-${tamanho}`} role="img" aria-label={`Kitnet ${numero}: ${rotulo}${detalhe ? `, ${detalhe}` : ""}`}>
      <span className="porta-num">{numero}</span>
      <span className="porta-pe"><Icone size={tamanho === "sm" ? 11 : 13} strokeWidth={2.6} aria-hidden /><span>{detalhe ?? rotulo}</span></span>
      <i className="porta-macaneta" aria-hidden />
    </div>
  );
}

export const numeroKitnet = (nome: string) => (nome.match(/\d+/)?.[0] ?? nome.slice(0, 3)).padStart(2, "0");
