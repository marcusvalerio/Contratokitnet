import { NextResponse } from "next/server";
import { q, HOJE, escopo } from "@/lib/db";
import { gerarCobrancas, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { enviarPush } from "@/lib/push";
import { brl } from "@/lib/format";

/** Roda todo dia de manhã (Vercel Cron, vercel.json). Para cada cobrança em aberto, avisa quem edita a empresa:
 *  - na véspera: "vence amanhã";
 *  - no dia: "vence hoje";
 *  - 2 dias depois sem baixa: "Já foi pago?" com dois botões, dar baixa ou mandar outra cobrança;
 *  - depois disso, a cada 5 dias, o mesmo lembrete, até ela dar baixa. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const empresas = await escopo.run(null, () => q<{ id: number }>("select id from empresas where ativa"));
  const resumo = [];
  for (const { id } of empresas) {
    resumo.push(await escopo.run(id, async () => {
      await gerarCobrancas();
      const lista = await q<CobrancaView>(`${SELECT_COBRANCA} where b.status='pendente' and b.vencimento <= ${HOJE} + 1 order by b.vencimento`);
      const editores = (await q<{ id: number }>("select id from usuarios where empresa_id=$1 and papel in ('admin','super')", [id])).map((x) => x.id);
      let enviados = 0;
      for (const b of lista) {
        const nome = b.inquilino.split(" ")[0], atraso = -b.dias, valor = brl(Number(b.valor) - Number(b.valor_recebido ?? 0));
        if (b.dias === 1)
          enviados += await enviarPush(editores, { title: `${b.kitnet}: ${nome} vence amanhã`, body: `${valor}. Toque para mandar o lembrete no WhatsApp.`, url: `/cobrancas/${b.id}/whatsapp`, tag: `cob-${b.id}` });
        else if (b.dias === 0)
          enviados += await enviarPush(editores, { title: `${b.kitnet}: ${nome} vence hoje`, body: `${valor}. Se já caiu o Pix, toque em "Já foi pago".`, url: `/?receber=${b.id}`, tag: `cob-${b.id}`,
            actions: [{ action: "pago", title: "Já foi pago" }, { action: "cobrar", title: "Lembrar no WhatsApp" }], urls: { pago: `/?receber=${b.id}`, cobrar: `/cobrancas/${b.id}/whatsapp` } });
        else if (atraso === 2 || (atraso > 2 && (atraso - 2) % 5 === 0))
          enviados += await enviarPush(editores, { title: `${b.kitnet}: ${nome} já pagou?`, body: `Venceu há ${atraso} dias e ainda não tem baixa. ${valor} em aberto.`, url: `/?receber=${b.id}`, tag: `cob-${b.id}`,
            actions: [{ action: "pago", title: "Sim, dar baixa" }, { action: "cobrar", title: "Cobrar de novo" }], urls: { pago: `/?receber=${b.id}`, cobrar: `/cobrancas/${b.id}/whatsapp` } });
      }
      return { empresa: id, emAberto: lista.length, enviados };
    }));
  }
  return NextResponse.json(resumo);
}
