import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "gk_sessao";
export type Papel = "super" | "admin" | "leitor";
export type Sessao = { id: number; nome: string; email: string; papel: Papel; empresa_id: number | null; empresa: string | null; troca: boolean };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET não configurado");
  return new TextEncoder().encode(s);
}

export async function criarSessao(u: Sessao) {
  const token = await new SignJWT(u).setProtectedHeader({ alg: "HS256" }).setExpirationTime("60d").sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
}

export async function lerToken(token?: string): Promise<Sessao | null> {
  if (!token) return null;
  try { return (await jwtVerify(token, secret())).payload as unknown as Sessao; } catch { return null; }
}

export async function sessao() {
  return lerToken((await cookies()).get(COOKIE)?.value);
}

/** Usuário logado, com senha já trocada. */
export async function exigirLogin() {
  const s = await sessao();
  if (!s) redirect("/login");
  if (s.troca) redirect("/trocar-senha");
  return s;
}

/** Usuário dentro de uma empresa (o super escolhe uma em /admin). */
export async function exigirUsuario() {
  const s = await exigirLogin();
  if (!s.empresa_id) redirect("/admin");
  return s;
}

export const podeEditar = (s: Sessao) => s.papel === "admin" || s.papel === "super";

export async function exigirAdmin() {
  const s = await exigirUsuario();
  if (!podeEditar(s)) throw new Error("Seu acesso é só de leitura.");
  return s;
}

export async function exigirSuper() {
  const s = await exigirLogin();
  if (s.papel !== "super") redirect("/");
  return s;
}
