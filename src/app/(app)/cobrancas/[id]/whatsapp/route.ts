import { NextResponse } from "next/server";
import { one, q } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { getConfig, SELECT_COBRANCA, mensagemCobranca, linkWhatsApp, type CobrancaView } from "@/lib/dados";

/** Atalho usado pelas notificações: registra o lembrete e abre o WhatsApp com a mensagem pronta. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const id = Number((await params).id);
  const b = await one<CobrancaView>(`${SELECT_COBRANCA} where b.id=$1`, [id]);
  if (!b) return NextResponse.redirect(new URL("/cobrancas", _.url));
  await q("update cobrancas set ultimo_lembrete_em=now() where id=$1", [id]);
  return NextResponse.redirect(linkWhatsApp(b.telefone, mensagemCobranca(b, await getConfig())));
}
