"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one, escopo } from "@/lib/db";
import { exigirSuper, criarSessao } from "@/lib/auth";

type Res = { erro?: string; ok?: string } | undefined;
const t = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function criarEmpresa(_: unknown, fd: FormData): Promise<Res> {
  await exigirSuper();
  const nome = t(fd, "nome"), admNome = t(fd, "adm_nome"), admEmail = t(fd, "adm_email").toLowerCase(), senha = t(fd, "adm_senha");
  if (!nome) return { erro: "Informe o nome da empresa." };
  if (admEmail && (!admNome || senha.length < 8)) return { erro: "Para criar o acesso, informe nome e uma senha provisória (6+)." };
  if (admEmail && (await one("select 1 from usuarios where email=$1", [admEmail]))) return { erro: "Esse e-mail já tem acesso." };
  const e = await one<{ id: number }>("insert into empresas (nome) values ($1) returning id", [nome]);
  await escopo.run(e!.id, () => q("insert into configuracoes (locadora_nome) values ($1)", [t(fd, "locadora") || nome]));
  if (admEmail) await q("insert into usuarios (nome,email,senha_hash,papel,empresa_id,troca_senha) values ($1,$2,$3,'admin',$4,true)", [admNome, admEmail, await bcrypt.hash(senha, 10), e!.id]);
  revalidatePath("/admin");
  return { ok: `Empresa "${nome}" criada${admEmail ? " com o acesso de " + admNome : ""}.` };
}

export async function criarAcesso(_: unknown, fd: FormData): Promise<Res> {
  await exigirSuper();
  const empresa = Number(fd.get("empresa_id")), nome = t(fd, "nome"), email = t(fd, "email").toLowerCase(), senha = t(fd, "senha");
  const papel = fd.get("papel") === "leitor" ? "leitor" : "admin";
  if (!empresa) return { erro: "Escolha a empresa." };
  if (!nome) return { erro: "Informe o nome da pessoa." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Informe um e-mail válido." };
  if (senha.length < 6) return { erro: "A senha provisória precisa ter pelo menos 6 caracteres." };
  if (await one("select 1 from usuarios where email=$1", [email])) return { erro: "Esse e-mail já tem acesso. Use Nova senha na lista de acessos." };
  try { await q("insert into usuarios (nome,email,senha_hash,papel,empresa_id,troca_senha) values ($1,$2,$3,$4,$5,true)", [nome, email, await bcrypt.hash(senha, 10), papel, empresa]); }
  catch (e) { console.error("criarAcesso", e); return { erro: "Não consegui criar o acesso. Tente de novo em instantes." }; }
  revalidatePath("/admin");
  return { ok: `Acesso criado. Mande para ${nome}: entrar em contratokitnet.vercel.app com ${email} e a senha ${senha}. Ela troca a senha no primeiro login.` };
}

export async function resetarSenha(_: unknown, fd: FormData): Promise<Res> {
  const eu = await exigirSuper();
  const id = Number(fd.get("id")), senha = t(fd, "senha");
  if (senha.length < 6) return { erro: "Senha provisória com 6+ caracteres." };
  if (id === eu.id) return { erro: "Para a sua senha, use Trocar senha." };
  await q("update usuarios set senha_hash=$2, troca_senha=true where id=$1", [id, await bcrypt.hash(senha, 10)]);
  return { ok: "Senha redefinida; a pessoa troca no próximo login." };
}

export async function removerAcesso(id: number) {
  const eu = await exigirSuper();
  if (id === eu.id) throw new Error("Você não pode remover a si mesmo.");
  await q("delete from usuarios where id=$1", [id]);
  revalidatePath("/admin");
}

export async function alternarEmpresa(id: number) {
  await exigirSuper();
  await q("update empresas set ativa = not ativa where id=$1", [id]);
  revalidatePath("/admin");
}

/** O administrador geral "entra" numa empresa para operar como ela. */
export async function entrarNaEmpresa(id: number | null) {
  const eu = await exigirSuper();
  const e = id ? await one<{ nome: string }>("select nome from empresas where id=$1", [id]) : null;
  await criarSessao({ ...eu, empresa_id: e ? id : null, empresa: e?.nome ?? null });
  redirect(e ? "/" : "/admin");
}
