"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { one, q } from "@/lib/db";
import { criarSessao, COOKIE, type Sessao } from "@/lib/auth";

export async function entrar(_: unknown, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  const u = await one<Sessao & { senha_hash: string }>("select id, nome, email, papel, senha_hash from usuarios where email = $1", [email]);
  if (!u || !(await bcrypt.compare(senha, u.senha_hash))) return { erro: "E-mail ou senha incorretos." };
  await criarSessao({ id: u.id, nome: u.nome, email: u.email, papel: u.papel });
  const volta = String(fd.get("volta") || "/");
  redirect(volta.startsWith("/") ? volta : "/");
}

export async function sair() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}

export async function criarPrimeiraAdmin(_: unknown, fd: FormData) {
  const [{ n }] = await q<{ n: number }>("select count(*)::int n from usuarios");
  if (n > 0) return { erro: "Já existe usuária cadastrada. Use o login." };
  const nome = String(fd.get("nome") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  if (!nome || !email || senha.length < 6) return { erro: "Preencha tudo (senha com 6+ caracteres)." };
  const hash = await bcrypt.hash(senha, 10);
  const u = await one<Sessao>("insert into usuarios (nome, email, senha_hash, papel) values ($1,$2,$3,'admin') returning id, nome, email, papel", [nome, email, hash]);
  await criarSessao(u!);
  redirect("/");
}
