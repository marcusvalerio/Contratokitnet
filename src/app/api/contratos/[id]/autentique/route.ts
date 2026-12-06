import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { one, q } from "@/lib/db";
import { sessao } from "@/lib/auth";
import { autentiqueAtivo, enviarParaAssinatura, statusDocumento, linkDeAssinatura } from "@/lib/autentique";
import { soDigitos } from "@/lib/format";

type Ct = { id: number; nome: string; email: string | null; telefone: string; kitnet: string; autentique_id: string | null; locadora_email: string | null };
const buscar = (id: number) => one<Ct>(`select c.id, i.nome, i.email, i.telefone, k.nome kitnet, c.autentique_id, cfg.locadora_email
  from contratos c join inquilinos i on i.id=c.inquilino_id join kitnets k on k.id=c.kitnet_id, configuracoes cfg where c.id=$1`, [id]);

/** Envia o PDF do contrato para assinatura. Body: FormData { pdf, via: "email" | "whatsapp" } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await sessao();
  if (!u || !u.empresa_id || (u.papel !== "admin" && u.papel !== "super")) return NextResponse.json({ erro: "Sem permissão" }, { status: 403 });
  if (!autentiqueAtivo()) return NextResponse.json({ erro: "Configure AUTENTIQUE_TOKEN no servidor." }, { status: 400 });
  const c = await buscar(Number((await params).id));
  if (!c) return NextResponse.json({ erro: "Contrato não encontrado" }, { status: 404 });
  const fd = await req.formData();
  const pdf = fd.get("pdf") as Blob | null;
  const via = fd.get("via") === "email" ? "email" : "whatsapp";
  if (!pdf) return NextResponse.json({ erro: "PDF ausente" }, { status: 400 });
  if (via === "email" && !c.email) return NextResponse.json({ erro: "Inquilino sem e-mail cadastrado." }, { status: 400 });
  const tel = soDigitos(c.telefone);
  const signers = [
    via === "email" ? { email: c.email!, action: "SIGN" as const } : { phone: "+55" + tel, delivery_method: "DELIVERY_METHOD_WHATSAPP", action: "SIGN" as const, name: c.nome },
    ...(c.locadora_email ? [{ email: c.locadora_email, action: "SIGN" as const }] : []),
  ];
  try {
    const doc = await enviarParaAssinatura(`Contrato ${c.kitnet} - ${c.nome}`, pdf, signers);
    const link = linkDeAssinatura(doc.signatures, c.locadora_email);
    await q("update contratos set autentique_id=$2, autentique_status='aguardando', autentique_link=$3 where id=$1", [c.id, doc.id, link]);
    revalidatePath(`/contratos/${c.id}`);
    return NextResponse.json({ ok: true, link });
  } catch (e) {
    return NextResponse.json({ erro: (e as Error).message }, { status: 502 });
  }
}

/** Atualiza o status da assinatura consultando a Autentique. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await sessao();
  if (!u) return NextResponse.json({ erro: "Sem sessão" }, { status: 401 });
  const c = await buscar(Number((await params).id));
  if (!c?.autentique_id) return NextResponse.json({ erro: "Contrato não enviado para assinatura" }, { status: 400 });
  try {
    const s = await statusDocumento(c.autentique_id);
    await q("update contratos set autentique_status=$2 where id=$1", [c.id, s.status]);
    revalidatePath(`/contratos/${c.id}`);
    return NextResponse.json(s);
  } catch (e) {
    return NextResponse.json({ erro: (e as Error).message }, { status: 502 });
  }
}
