import * as webpush from "web-push";
import { q } from "./db";

let ok = false;
function configurar() {
  if (ok) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", pub, priv);
  return (ok = true);
}

export async function enviarPush(usuarioIds: number[], payload: { title: string; body: string; url?: string; tag?: string; actions?: { action: string; title: string }[]; urls?: Record<string, string> }) {
  if (!configurar()) return 0;
  const subs = await q<{ id: number; endpoint: string; p256dh: string; auth: string }>(
    "select * from push_subscriptions where usuario_id = any($1)", [usuarioIds]);
  let n = 0;
  await Promise.all(subs.map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload)); n++; }
    catch (e) { if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await q("delete from push_subscriptions where id=$1", [s.id]); }
  }));
  return n;
}
