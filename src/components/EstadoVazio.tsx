import { Porta, type EstadoPorta } from "./Porta";

export function EstadoVazio({ titulo, texto, estado = "vaga", children }: { titulo: string; texto?: string; estado?: EstadoPorta; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <div className="w-16"><Porta numero="" estado={estado} tamanho="sm" detalhe=" " /></div>
      <h3 className="titulo-secao">{titulo}</h3>
      {texto && <p className="max-w-[36ch] text-tinta2">{texto}</p>}
      {children}
    </div>
  );
}
