import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { sessao } from "@/lib/auth";
import { enviarPush } from "@/lib/push";

export async function POST(req: Request) {
  const u = await sessao();
  if (!u) return NextResponse.json({ erro: "Sem sessão" }, { status: 401 });
  const s = await req.json();
  if (!s?.endpoint || !s?.keys?.p256dh) return NextResponse.json({ erro: "Inscrição inválida" }, { status: 400 });
  await q(`insert into push_subscriptions (usuario_id, endpoint, p256dh, auth) values ($1,$2,$3,$4)
    on conflict (endpoint) do update set usuario_id=excluded.usuario_id, p256dh=excluded.p256dh, auth=excluded.auth`, [u.id, s.endpoint, s.keys.p256dh, s.keys.auth]);
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const u = await sessao();
  if (!u) return NextResponse.json({ erro: "Sem sessão" }, { status: 401 });
  const n = await enviarPush([u.id], { title: "Kitnets Beth 🏠", body: "Avisos ativados! Você vai receber os lembretes de aluguel aqui.", url: "/" });
  return NextResponse.json({ enviados: n });
}
