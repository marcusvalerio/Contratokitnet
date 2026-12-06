"use server";
import { headers } from "next/headers";
import { escopo, escopoConvite, one, q } from "@/lib/db";
import { hashToken, tokenValido, cpfValido, VERSAO_AVISO } from "@/lib/convite";
import { enviarPush } from "@/lib/push";

const CAMPOS = ["nome", "cpf", "rg", "telefone", "email", "nome_pix", "contato_parente", "endereco_anterior", "profissao"] as const;
const tentativas = new Map<string, number[]>();

export type ResConvite = { erro?: string; campo?: string; ok?: boolean; nome?: string };

/** Envio do cadastro: token válido, uso único garantido no banco (update ... where status='aberto'), campos limitados. */
export async function enviarCadastro(token: string, _: unknown, fd: FormData): Promise<ResConvite> {
  if (!tokenValido(token)) return { erro: "Link inválido." };
  if (String(fd.get("site") ?? "")) return { ok: true }; // honeypot
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "?";
  const agora = Date.now(), lista = (tentativas.get(ip) ?? []).filter((t) => agora - t < 600_000);
  if (lista.length >= 10) return { erro: "Muitas tentativas. Espere alguns minutos e tente de novo." };
  tentativas.set(ip, [...lista, agora]);

  const d: Record<string, string> = {};
  for (const c of CAMPOS) d[c] = String(fd.get(c) ?? "").trim().slice(0, 200);
  if (d.nome.split(/\s+/).length < 2) return { erro: "Escreva seu nome completo.", campo: "nome" };
  if (!cpfValido(d.cpf)) return { erro: "Confere os números do CPF.", campo: "cpf" };
  if (d.telefone.replace(/\D/g, "").length < 10) return { erro: "Confere o número do WhatsApp com DDD.", campo: "telefone" };
  if (fd.get("aceite") !== "sim") return { erro: "Para enviar, marque que concorda com o uso dos dados.", campo: "aceite" };

  const hash = hashToken(token);
  const r = await escopoConvite.run(hash, () => one<{ id: number; empresa_id: number; kitnet_id: number }>(
    `update convites set status='recebido', dados=$2, aceite_em=now(), aceite_versao=$3, recebido_em=now()
     where token_hash=$1 and status='aberto' and expira_em > now() returning id, empresa_id, kitnet_id`, [hash, JSON.stringify(d), VERSAO_AVISO]));
  if (!r) return { erro: "Este link já foi usado ou venceu. Peça um novo ao locador." };

  await escopoConvite.run(hash, () => escopo.run(r.empresa_id, async () => {
    await q("insert into eventos (tipo, ref) values ('convite_recebido', $1)", [r.id]);
    const k = await one<{ nome: string }>("select nome from kitnets where id=$1", [r.kitnet_id]);
    const us = await q<{ id: number }>("select id from usuarios where empresa_id=$1 and papel in ('admin','super')", [r.empresa_id]);
    await enviarPush(us.map((u) => u.id), { title: "Cadastro para conferir", body: `${d.nome.split(" ")[0]} preencheu o cadastro da ${k?.nome ?? "kitnet"}.`, url: `/convites/${r.id}` }).catch(() => {});
  }));
  return { ok: true, nome: d.nome.split(" ")[0] };
}
