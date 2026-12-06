"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { gerarCobrancas } from "@/lib/dados";

const txt = (fd: FormData, k: string) => { const v = String(fd.get(k) ?? "").trim(); return v || null; };
const num = (fd: FormData, k: string) => {
  const v = txt(fd, k); if (v == null) return null;
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
type Res = { erro?: string; ok?: string } | undefined;
const tudo = () => revalidatePath("/", "layout");

// ---------- Kitnets ----------
export async function salvarKitnet(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "id"), nome = txt(fd, "nome");
  if (!nome) return { erro: "Informe o nome da kitnet." };
  try {
    if (id) await q("update kitnets set nome=$1, descricao=$2, valor_sugerido=$3, ativa=$4 where id=$5", [nome, txt(fd, "descricao"), num(fd, "valor_sugerido"), fd.get("ativa") !== "off", id]);
    else await q("insert into kitnets (nome, descricao, valor_sugerido) values ($1,$2,$3)", [nome, txt(fd, "descricao"), num(fd, "valor_sugerido")]);
  } catch { return { erro: "Já existe uma kitnet com esse nome." }; }
  tudo();
  return { ok: "Kitnet salva!" };
}

export async function excluirKitnet(id: number) {
  await exigirAdmin();
  const usada = await one("select 1 from contratos where kitnet_id=$1 limit 1", [id]);
  if (usada) await q("update kitnets set ativa=false where id=$1", [id]);
  else await q("delete from kitnets where id=$1", [id]);
  tudo();
}

// ---------- Inquilinos ----------
export async function salvarInquilino(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "id");
  const nome = txt(fd, "nome"), telefone = txt(fd, "telefone");
  if (!nome || !telefone) return { erro: "Nome e telefone são obrigatórios." };
  const vals = [nome, txt(fd, "cpf"), txt(fd, "rg"), telefone, txt(fd, "email"), txt(fd, "contato_parente"), txt(fd, "endereco_anterior"), txt(fd, "observacoes")];
  let novoId = id;
  if (id) await q("update inquilinos set nome=$1,cpf=$2,rg=$3,telefone=$4,email=$5,contato_parente=$6,endereco_anterior=$7,observacoes=$8 where id=$9", [...vals, id]);
  else novoId = (await one<{ id: number }>("insert into inquilinos (nome,cpf,rg,telefone,email,contato_parente,endereco_anterior,observacoes) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id", vals))!.id;
  tudo();
  redirect(`/inquilinos/${novoId}${id ? "" : "?novo=1"}`);
}

export async function excluirInquilino(id: number) {
  await exigirAdmin();
  const tem = await one("select 1 from contratos where inquilino_id=$1 limit 1", [id]);
  if (tem) throw new Error("Inquilino tem contratos; encerre-os em vez de excluir.");
  await q("delete from inquilinos where id=$1", [id]);
  tudo();
  redirect("/inquilinos");
}

// ---------- Contratos ----------
export async function criarContrato(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const inq = num(fd, "inquilino_id"), kit = num(fd, "kitnet_id"), valor = num(fd, "valor_aluguel"), dia = num(fd, "dia_vencimento");
  const inicio = txt(fd, "data_inicio");
  if (!inq || !kit || !valor || !dia || !inicio) return { erro: "Preencha inquilino, kitnet, valor, dia de vencimento e data de início." };
  if (dia < 1 || dia > 31) return { erro: "Dia de vencimento deve ser entre 1 e 31." };
  const ocupada = await one<{ nome: string }>("select i.nome from contratos c join inquilinos i on i.id=c.inquilino_id where c.kitnet_id=$1 and c.status='ativo'", [kit]);
  if (ocupada) return { erro: `Essa kitnet já tem contrato ativo com ${ocupada.nome}. Encerre-o antes.` };
  const situ = txt(fd, "taxa_situacao") ?? "pago";
  const r = await one<{ id: number }>(
    `insert into contratos (inquilino_id,kitnet_id,valor_aluguel,dia_vencimento,data_inicio,prazo_meses,taxa_fianca,taxa_situacao,taxa_data,local_assinatura,cobrar_desde)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
    [inq, kit, valor, dia, inicio, num(fd, "prazo_meses") ?? 6, num(fd, "taxa_fianca") ?? 0, situ, situ === "data_acordada" ? txt(fd, "taxa_data") : null, txt(fd, "local_assinatura"), txt(fd, "cobrar_desde") ?? inicio]);
  await gerarCobrancas();
  tudo();
  redirect(`/contratos/${r!.id}?novo=1`);
}

export async function encerrarContrato(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "id"), saida = txt(fd, "data_saida");
  if (!id || !saida) return { erro: "Informe a data de saída." };
  await q("update contratos set status='encerrado', data_saida=$2, motivo_saida=$3 where id=$1", [id, saida, txt(fd, "motivo_saida")]);
  await q("update cobrancas set status='cancelado' where contrato_id=$1 and status='pendente' and vencimento > $2", [id, saida]);
  tudo();
  return { ok: "Contrato encerrado." };
}

export async function reajustarContrato(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "id"), valor = num(fd, "valor_aluguel"), dia = num(fd, "dia_vencimento");
  if (!id || !valor || !dia) return { erro: "Valor e dia são obrigatórios." };
  await q("update contratos set valor_aluguel=$2, dia_vencimento=$3 where id=$1", [id, valor, dia]);
  // atualiza cobranças futuras ainda abertas
  await q(`update cobrancas set valor=$2,
      vencimento = (competencia + (least($3::int, extract(day from (competencia + interval '1 month - 1 day'))::int) - 1) * interval '1 day')::date
    where contrato_id=$1 and status='pendente' and vencimento >= (now() at time zone 'America/Sao_Paulo')::date`, [id, valor, dia]);
  tudo();
  return { ok: "Contrato atualizado; cobranças em aberto ajustadas." };
}

export async function salvarAutentique(id: number, dados: { autentique_id: string; autentique_status: string; autentique_link: string | null }) {
  await exigirAdmin();
  await q("update contratos set autentique_id=$2, autentique_status=$3, autentique_link=$4 where id=$1", [id, dados.autentique_id, dados.autentique_status, dados.autentique_link]);
  tudo();
}

// ---------- Cobranças ----------
export async function registrarPagamento(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "id");
  if (!id) return { erro: "Cobrança inválida." };
  await q("update cobrancas set status='pago', pago_em=$2, valor_pago=$3, forma_pagamento=$4, observacao=$5 where id=$1",
    [id, txt(fd, "pago_em"), num(fd, "valor_pago"), txt(fd, "forma_pagamento") ?? "Pix", txt(fd, "observacao")]);
  tudo();
  return { ok: "Pagamento registrado!" };
}

export async function desfazerPagamento(id: number) {
  await exigirAdmin();
  await q("update cobrancas set status='pendente', pago_em=null, valor_pago=null, forma_pagamento=null where id=$1", [id]);
  tudo();
}

export async function marcarLembrete(id: number) {
  await exigirAdmin();
  await q("update cobrancas set ultimo_lembrete_em=now() where id=$1", [id]);
  tudo();
}

// ---------- Configurações / usuários ----------
export async function salvarConfig(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const campos = ["locadora_nome","locadora_cpf","locadora_telefone","endereco_imovel","cidade_assinatura","chave_pix","msg_lembrete","msg_atraso","msg_recibo"];
  await q(`update configuracoes set ${campos.map((c, i) => `${c}=$${i + 1}`).join(",")}, multa_percent=$10, juros_dia_percent=$11, dias_aviso=$12 where id=1`,
    [...campos.map((c) => txt(fd, c) ?? (c === "chave_pix" ? null : "")), num(fd, "multa_percent") ?? 10, num(fd, "juros_dia_percent") ?? 0.033, num(fd, "dias_aviso") ?? 1]);
  tudo();
  return { ok: "Ajustes salvos!" };
}

export async function criarUsuario(_: unknown, fd: FormData): Promise<Res> {
  const eu = await exigirAdmin();
  const nome = txt(fd, "nome"), email = txt(fd, "email")?.toLowerCase(), senha = String(fd.get("senha") ?? "");
  const papel = fd.get("papel") === "admin" ? "admin" : "leitor";
  if (!nome || !email || senha.length < 8) return { erro: "Preencha nome, e-mail e uma senha provisória (8+). A pessoa troca no primeiro acesso." };
  try { await q("insert into usuarios (nome,email,senha_hash,papel,empresa_id,troca_senha) values ($1,$2,$3,$4,$5,true)", [nome, email, await bcrypt.hash(senha, 10), papel, eu.empresa_id]); }
  catch { return { erro: "E-mail já cadastrado." }; }
  tudo();
  return { ok: "Acesso criado!" };
}

export async function removerUsuario(id: number) {
  const eu = await exigirAdmin();
  if (eu.id === id) throw new Error("Você não pode remover a si mesma.");
  await q("delete from usuarios where id=$1 and empresa_id=$2 and papel <> 'super'", [id, eu.empresa_id]);
  tudo();
}

// ---------- Comprovantes ----------
export async function registrarComprovante(c: { tipo: string; inquilino_id: number | null; valor: number | null; data: string; dados: Record<string, unknown> }) {
  const eu = await exigirAdmin();
  const r = await one<{ id: number; numero: number }>(
    `insert into comprovantes (tipo, inquilino_id, numero, valor, data, dados, criado_por)
     values ($1, $2, coalesce((select max(numero) from comprovantes), 0) + 1, $3, $4, $5, $6) returning id, numero`,
    [c.tipo, c.inquilino_id, c.valor, c.data, JSON.stringify(c.dados), eu.id]);
  revalidatePath("/comprovantes");
  return r!;
}

export async function excluirComprovante(id: number) {
  await exigirAdmin();
  await q("delete from comprovantes where id=$1", [id]);
  revalidatePath("/comprovantes");
}
