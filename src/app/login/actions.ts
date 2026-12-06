"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { one, q, escopo } from "@/lib/db";
import { criarSessao, sessao, COOKIE, type Sessao } from "@/lib/auth";

type Linha = { id: number; nome: string; email: string; papel: Sessao["papel"]; empresa_id: number | null; empresa: string | null; troca_senha: boolean; senha_hash: string };
const BUSCA = `select u.id, u.nome, u.email, u.papel, u.empresa_id, e.nome empresa, u.troca_senha, u.senha_hash
  from usuarios u left join empresas e on e.id = u.empresa_id`;

const paraSessao = (u: Linha): Sessao => ({ id: u.id, nome: u.nome, email: u.email, papel: u.papel, empresa_id: u.empresa_id, empresa: u.empresa, troca: u.troca_senha });

export async function entrar(_: unknown, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  const u = await one<Linha>(`${BUSCA} where u.email = $1`, [email]);
  if (!u || !(await bcrypt.compare(senha, u.senha_hash))) return { erro: "E-mail ou senha incorretos." };
  if (u.empresa_id) {
    const e = await one<{ ativa: boolean }>("select ativa from empresas where id=$1", [u.empresa_id]);
    if (!e?.ativa) return { erro: "Esta empresa está desativada. Fale com o administrador." };
  }
  await criarSessao(paraSessao(u));
  if (u.empresa_id) await escopo.run(u.empresa_id, () => q("insert into eventos (usuario_id, tipo) values ($1,'acesso')", [u.id])).catch(() => {});
  if (u.troca_senha) redirect("/trocar-senha");
  if (u.papel === "super" && !u.empresa_id) redirect("/admin");
  const volta = String(fd.get("volta") || "/");
  redirect(volta.startsWith("/") ? volta : "/");
}

export async function trocarSenha(_: unknown, fd: FormData) {
  const s = await sessao();
  if (!s) redirect("/login");
  const nova = String(fd.get("nova") ?? ""), conf = String(fd.get("confirma") ?? "");
  if (nova.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (nova !== conf) return { erro: "As senhas não conferem." };
  if (/^(\d)\1*$|^123456789?$|^12345678$/.test(nova)) return { erro: "Escolha uma senha menos óbvia." };
  await q("update usuarios set senha_hash=$2, troca_senha=false where id=$1", [s.id, await bcrypt.hash(nova, 10)]);
  await criarSessao({ ...s, troca: false });
  redirect(s.empresa_id ? "/" : "/admin");
}

export async function sair() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}

/** Primeiro acesso de uma instalação nova: cria o administrador geral. */
export async function criarPrimeiraAdmin(_: unknown, fd: FormData) {
  const [{ n }] = await q<{ n: number }>("select count(*)::int n from usuarios");
  if (n > 0) return { erro: "Já existe usuário cadastrado. Use o login." };
  const nome = String(fd.get("nome") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  if (!nome || !email || senha.length < 8) return { erro: "Preencha tudo (senha com 8+ caracteres)." };
  const u = await one<Linha>("insert into usuarios (nome, email, senha_hash, papel) values ($1,$2,$3,'super') returning id, nome, email, papel, empresa_id, null as empresa, troca_senha, ''::text senha_hash", [nome, email, await bcrypt.hash(senha, 10)]);
  await criarSessao(paraSessao(u!));
  redirect("/admin");
}
