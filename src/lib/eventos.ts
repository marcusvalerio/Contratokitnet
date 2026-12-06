import { q } from "./db";
import { sessao } from "./auth";

/** Tipos de ação registrados para a Central do admin (só contagens; nada de dado pessoal). */
export type TipoEvento = "baixa" | "baixa_estornada" | "whatsapp_aberto" | "cobranca_enviada" | "recibo" | "inquilino" | "contrato" | "saida"
  | "convite_criado" | "convite_recebido" | "convite_aprovado" | "convite_recusado" | "acesso" | "onboarding";

export async function registrarEvento(tipo: TipoEvento, ref?: number | null) {
  const u = await sessao();
  await q("insert into eventos (usuario_id, tipo, ref) values ($1,$2,$3)", [u?.id ?? null, tipo, ref ?? null]).catch(() => {});
}
