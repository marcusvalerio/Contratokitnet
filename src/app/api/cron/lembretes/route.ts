import { NextResponse } from "next/server";
import { q, HOJE, escopo } from "@/lib/db";
import { gerarCobrancas, getConfig, SELECT_COBRANCA, type CobrancaView } from "@/lib/dados";
import { enviarPush } from "@/lib/push";
import { brl } from "@/lib/format";

/** Rodado diariamente pela Vercel Cron (vercel.json). Para cada empresa: gera cobranças e avisa por push. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const empresas = await escopo.run(null, () => q<{ id: number }>("select id from empresas where ativa"));
  const resumo = [];
  for (const { id } of empresas) {
    resumo.push(await escopo.run(id, async () => {
      await gerarCobrancas();
      const cfg = await getConfig();
      if (!cfg) return { empresa: id, enviados: 0 };
      const lista = await q<CobrancaView>(`${SELECT_COBRANCA} where b.status='pendente' and b.vencimento <= ${HOJE} + $1::int order by b.vencimento`, [cfg.dias_aviso]);
      const editores = (await q<{ id: number }>("select id from usuarios where empresa_id=$1 and papel='admin'", [id])).map((x) => x.id);
      const todos = (await q<{ id: number }>("select id from usuarios where empresa_id=$1", [id])).map((x) => x.id);
      let enviados = 0;
      for (const b of lista.filter((x) => x.dias >= 0)) {
        const quando = b.dias === 0 ? "vence hoje" : b.dias === 1 ? "vence amanhã" : `vence em ${b.dias} dias`;
        enviados += await enviarPush(editores, { title: `Aluguel de ${b.inquilino.split(" ")[0]} ${quando}`, body: `${b.kitnet} · ${brl(b.valor)}. Toque para mandar o lembrete no WhatsApp.`, url: `/cobrancas/${b.id}/whatsapp`, tag: `cob-${b.id}` });
      }
      const atrasados = lista.filter((x) => x.dias < 0);
      if (atrasados.length) {
        const total = atrasados.reduce((s, b) => s + Number(b.valor), 0);
        enviados += await enviarPush(todos, { title: `${atrasados.length} aluguel(is) em atraso`, body: `${atrasados.map((b) => b.inquilino.split(" ")[0]).join(", ")} · total ${brl(total)}`, url: "/cobrancas?f=atrasadas", tag: "atrasados" });
      }
      return { empresa: id, vencendo: lista.length - atrasados.length, atrasados: atrasados.length, enviados };
    }));
  }
  return NextResponse.json(resumo);
}
