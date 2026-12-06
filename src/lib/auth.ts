import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "kb_sessao";
export type Sessao = { id: number; nome: string; email: string; papel: "admin" | "leitor" };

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

export async function exigirUsuario() {
  const s = await sessao();
  if (!s) redirect("/login");
  return s;
}

export async function exigirAdmin() {
  const s = await exigirUsuario();
  if (s.papel !== "admin") throw new Error("Apenas a administradora pode fazer isso.");
  return s;
}
