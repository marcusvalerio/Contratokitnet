"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { gerarCobrancas } from "@/lib/dados";
import { registrarEvento } from "@/lib/eventos";
import { gerarToken, hashToken } from "@/lib/convite";
import { hojeISO } from "@/lib/format";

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
  const vals = [nome, txt(fd, "cpf"), txt(fd, "rg"), telefone, txt(fd, "email"), txt(fd, "contato_parente"), txt(fd, "endereco_anterior"), txt(fd, "observacoes"), txt(fd, "nome_pix")];
  let novoId = id;
  if (id) await q("update inquilinos set nome=$1,cpf=$2,rg=$3,telefone=$4,email=$5,contato_parente=$6,endereco_anterior=$7,observacoes=$8,nome_pix=$9 where id=$10", [...vals, id]);
  else novoId = (await one<{ id: number }>("insert into inquilinos (nome,cpf,rg,telefone,email,contato_parente,endereco_anterior,observacoes,nome_pix) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id", vals))!.id;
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
  await registrarEvento("contrato", r!.id);
  tudo();
  redirect(`/contratos/${r!.id}?novo=1`);
}

export async function encerrarContrato(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "id"), saida = txt(fd, "data_saida");
  if (!id || !saida) return { erro: "Informe a data de saída." };
  await q("update contratos set status='encerrado', data_saida=$2, motivo_saida=$3 where id=$1", [id, saida, txt(fd, "motivo_saida")]);
  await q("update cobrancas set status='cancelado' where contrato_id=$1 and status='pendente' and vencimento > $2", [id, saida]);
  await registrarEvento("saida", id);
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
/** Recalcula a cobrança a partir dos pagamentos não estornados. Pago quando o recebido cobre o aluguel. */
async function recalcular(cobrancaId: number) {
  await q(`with p as (select coalesce(sum(valor),0) total, max(pago_em) ultimo,
        (select forma from pagamentos where cobranca_id=$1 and estornado_em is null order by criado_em desc limit 1) forma
      from pagamentos where cobranca_id=$1 and estornado_em is null)
    update cobrancas b set valor_recebido=p.total,
      status = case when p.total >= b.valor then 'pago' else 'pendente' end,
      pago_em = case when p.total >= b.valor then p.ultimo end,
      valor_pago = case when p.total > 0 then p.total end,
      forma_pagamento = p.forma
    from p where b.id=$1`, [cobrancaId]);
}

export type ResBaixa = { erro?: string; pagamentoId?: number; quitou?: boolean; restante?: number };
/** Baixa: valor cheio por padrão; "outro valor" vira pagamento parcial e o saldo continua na fila. */
export async function darBaixa(c: { id: number; forma: string; valor?: number | null; data?: string | null; observacao?: string | null }): Promise<ResBaixa> {
  const eu = await exigirAdmin();
  const b = await one<{ valor: string; valor_recebido: string; status: string }>("select valor, valor_recebido, status from cobrancas where id=$1", [c.id]);
  if (!b || b.status === "cancelado") return { erro: "Cobrança não encontrada." };
  const saldo = Number(b.valor) - Number(b.valor_recebido);
  const valor = c.valor && c.valor > 0 ? c.valor : saldo;
  if (!(valor > 0)) return { erro: "Essa cobrança já está paga." };
  const r = await one<{ id: number }>("insert into pagamentos (cobranca_id, valor, forma, pago_em, observacao, usuario_id) values ($1,$2,$3,$4,$5,$6) returning id",
    [c.id, valor, c.forma, c.data || hojeISO(), c.observacao ?? null, eu.id]);
  await recalcular(c.id);
  await registrarEvento("baixa", c.id);
  tudo();
  const restante = Math.max(0, saldo - valor);
  return { pagamentoId: r!.id, quitou: restante <= 0.004, restante };
}

/** Desfazer: o pagamento é estornado, não apagado. O histórico fica. */
export async function estornarPagamento(pagamentoId: number) {
  await exigirAdmin();
  const p = await one<{ cobranca_id: number }>("update pagamentos set estornado_em=now() where id=$1 and estornado_em is null returning cobranca_id", [pagamentoId]);
  if (!p) return;
  await recalcular(p.cobranca_id);
  await registrarEvento("baixa_estornada", p.cobranca_id);
  tudo();
}

export async function desfazerPagamento(cobrancaId: number) {
  await exigirAdmin();
  await q("update pagamentos set estornado_em=now() where cobranca_id=$1 and estornado_em is null", [cobrancaId]);
  await recalcular(cobrancaId);
  await registrarEvento("baixa_estornada", cobrancaId);
  tudo();
}

/** Só sabemos que o WhatsApp foi aberto; "enviada" depende da Beth confirmar. */
export async function marcarLembrete(id: number) {
  await exigirAdmin();
  await registrarEvento("whatsapp_aberto", id);
}
export async function confirmarEnvio(id: number) {
  await exigirAdmin();
  await q("update cobrancas set ultimo_lembrete_em=now() where id=$1", [id]);
  await registrarEvento("cobranca_enviada", id);
  tudo();
}

// ---------- Convite de cadastro ----------
export async function criarConvite(kitnetId: number) {
  await exigirAdmin();
  const ocupada = await one("select 1 from contratos where kitnet_id=$1 and status='ativo'", [kitnetId]);
  if (ocupada) throw new Error("Essa kitnet já está ocupada.");
  await q("update convites set status='cancelado', dados=null where kitnet_id=$1 and status='aberto'", [kitnetId]);
  const token = gerarToken();
  const r = await one<{ id: number }>("insert into convites (kitnet_id, token_hash, expira_em) values ($1,$2, now() + interval '7 days') returning id", [kitnetId, hashToken(token)]);
  await registrarEvento("convite_criado", r!.id);
  tudo();
  return { token };
}

export async function cancelarConvite(id: number) {
  await exigirAdmin();
  await q("update convites set status='cancelado', dados=null where id=$1 and status in ('aberto','recebido')", [id]);
  tudo();
}

export async function recusarConvite(id: number) {
  await exigirAdmin();
  await q("update convites set status='recusado', dados=null where id=$1 and status='recebido'", [id]);
  await registrarEvento("convite_recusado", id);
  tudo();
  redirect("/kitnets");
}

/** Aprovar: o cadastro conferido vira inquilino e o contrato abre já com inquilino e kitnet. */
export async function aprovarConvite(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const id = num(fd, "convite_id");
  const c = await one<{ kitnet_id: number; status: string }>("select kitnet_id, status from convites where id=$1", [id]);
  if (!c || c.status !== "recebido") return { erro: "Esse cadastro não está aguardando conferência." };
  const nome = txt(fd, "nome"), telefone = txt(fd, "telefone");
  if (!nome || !telefone) return { erro: "Nome e WhatsApp são obrigatórios." };
  const r = await one<{ id: number }>(`insert into inquilinos (nome,cpf,rg,telefone,email,contato_parente,endereco_anterior,observacoes,nome_pix)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
    [nome, txt(fd, "cpf"), txt(fd, "rg"), telefone, txt(fd, "email"), txt(fd, "contato_parente"), txt(fd, "endereco_anterior"), txt(fd, "observacoes"), txt(fd, "nome_pix")]);
  await q("update convites set status='aprovado', dados=null where id=$1", [id]);
  await registrarEvento("convite_aprovado", id);
  tudo();
  redirect(`/contratos/novo?inquilino=${r!.id}&kitnet=${c.kitnet_id}`);
}

// ---------- Configurações / usuários ----------
export async function salvarConfig(_: unknown, fd: FormData): Promise<Res> {
  await exigirAdmin();
  const campos = ["locadora_nome","locadora_cpf","locadora_telefone","endereco_imovel","cidade_assinatura","chave_pix","msg_lembrete","msg_atraso","msg_recibo"];
  await q(`update configuracoes set ${campos.map((c, i) => `${c}=$${i + 1}`).join(",")}, multa_percent=$10, juros_dia_percent=$11, dias_aviso=$12`,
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

/** Onboarding: guarda os dados da locadora, cria as portas e, se ela quiser, já coloca quem mora em cada uma. */
type Morador = { porta: number; nome: string; telefone: string; valor: number; dia: number };
export async function concluirOnboarding(_: unknown, fd: FormData): Promise<{ erro?: string; primeira?: number; vaga?: number }> {
  await exigirAdmin();
  const nome = txt(fd, "locadora_nome"), qtd = Math.min(60, Math.max(1, Number(fd.get("quantidade")) || 0)), valor = num(fd, "valor");
  if (!nome) return { erro: "Diga o seu nome completo, ele vai no contrato." };
  let moradores: Morador[] = [];
  try { moradores = (JSON.parse(String(fd.get("moradores") ?? "[]")) as Morador[]).filter((m) => m && m.porta >= 1 && m.porta <= qtd && String(m.nome ?? "").trim()); } catch { /* ignora */ }
  await q(`update configuracoes set locadora_nome=$1, locadora_cpf=coalesce($2, locadora_cpf), locadora_telefone=coalesce($3, locadora_telefone),
    chave_pix=coalesce($4, chave_pix), endereco_imovel=coalesce($5, endereco_imovel), cidade_assinatura=coalesce($6, cidade_assinatura)`,
    [nome, txt(fd, "locadora_cpf"), txt(fd, "locadora_telefone"), txt(fd, "chave_pix"), txt(fd, "endereco_imovel"), txt(fd, "cidade_assinatura")]);
  const ids = new Map<number, number>();
  for (let i = 1; i <= qtd; i++) {
    const n = `Kitnet ${String(i).padStart(2, "0")}`;
    await q("insert into kitnets (nome, valor_sugerido) values ($1,$2) on conflict do nothing", [n, valor]);
    const k = await one<{ id: number }>("select id from kitnets where nome=$1", [n]);
    if (k) ids.set(i, k.id);
  }
  const hoje = hojeISO(), mes = hoje.slice(0, 8) + "01";
  for (const m of moradores) {
    const kit = ids.get(m.porta); if (!kit) continue;
    const ocupada = await one("select 1 from contratos where kitnet_id=$1 and status='ativo'", [kit]); if (ocupada) continue;
    const inq = await one<{ id: number }>("insert into inquilinos (nome, telefone) values ($1,$2) returning id", [String(m.nome).trim().slice(0, 200), String(m.telefone ?? "").replace(/\D/g, "").slice(0, 13)]);
    if (Number(m.valor) > 0) await q("update kitnets set valor_sugerido=$1 where id=$2", [Number(m.valor), kit]); // cada porta guarda o seu aluguel
    const dia = Math.min(31, Math.max(1, Math.round(Number(m.dia) || 10)));
    await q(`insert into contratos (inquilino_id,kitnet_id,valor_aluguel,dia_vencimento,data_inicio,prazo_meses,taxa_fianca,taxa_situacao,cobrar_desde)
      values ($1,$2,$3,$4,$5,6,0,'pago',$6)`, [inq!.id, kit, Number(m.valor) > 0 ? Number(m.valor) : (valor ?? 0), dia, hoje, mes]);
  }
  if (moradores.length) await gerarCobrancas();
  const vaga = await one<{ id: number }>("select k.id from kitnets k where k.ativa and not exists (select 1 from contratos c where c.kitnet_id=k.id and c.status='ativo') order by k.nome limit 1");
  await registrarEvento("onboarding"); // sem revalidar: a tela de boas-vindas redirecionaria antes do passo final
  return { primeira: ids.get(1), vaga: vaga?.id };
}
