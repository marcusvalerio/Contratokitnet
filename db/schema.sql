-- Esquema do banco (Neon / Postgres). Já aplicado no projeto Neon "kitnets-beth".
create table usuarios (id serial primary key, nome text not null, email text not null unique, senha_hash text not null,
  papel text not null default 'leitor' check (papel in ('admin','leitor')), criado_em timestamptz not null default now());
create table configuracoes (id int primary key default 1 check (id=1), locadora_nome text not null default 'Elizabeth Pacheco da Silva',
  locadora_cpf text not null default '', locadora_telefone text not null default '', locadora_email text, endereco_imovel text not null default '',
  cidade_assinatura text not null default 'Campo Grande, RJ', chave_pix text, multa_percent numeric(5,2) not null default 10,
  juros_dia_percent numeric(5,3) not null default 0.033, dias_aviso int not null default 1,
  msg_lembrete text not null default '', msg_atraso text not null default '', msg_recibo text not null default '');
insert into configuracoes (id) values (1);
create table kitnets (id serial primary key, nome text not null unique, descricao text, valor_sugerido numeric(10,2), ativa boolean not null default true, criado_em timestamptz not null default now());
create table inquilinos (id serial primary key, nome text not null, cpf text, rg text, telefone text not null, email text, contato_parente text,
  endereco_anterior text, observacoes text, criado_em timestamptz not null default now());
create table contratos (id serial primary key, inquilino_id int not null references inquilinos(id) on delete restrict,
  kitnet_id int not null references kitnets(id) on delete restrict, valor_aluguel numeric(10,2) not null,
  dia_vencimento int not null check (dia_vencimento between 1 and 31), data_inicio date not null, prazo_meses int not null default 6,
  data_saida date, motivo_saida text, taxa_fianca numeric(10,2) not null default 0,
  taxa_situacao text not null default 'pago' check (taxa_situacao in ('pago','primeiro_aluguel','data_acordada')), taxa_data date,
  local_assinatura text, status text not null default 'ativo' check (status in ('ativo','encerrado')), cobrar_desde date,
  autentique_id text, autentique_status text, autentique_link text, criado_em timestamptz not null default now());
create unique index contratos_kitnet_ativo on contratos(kitnet_id) where status='ativo';
create table cobrancas (id serial primary key, contrato_id int not null references contratos(id) on delete cascade, competencia date not null,
  vencimento date not null, valor numeric(10,2) not null, status text not null default 'pendente' check (status in ('pendente','pago','cancelado')),
  pago_em date, valor_pago numeric(10,2), forma_pagamento text, observacao text, ultimo_lembrete_em timestamptz,
  criado_em timestamptz not null default now(), unique (contrato_id, competencia));
create index cobrancas_venc on cobrancas(vencimento) where status='pendente';
create table push_subscriptions (id serial primary key, usuario_id int not null references usuarios(id) on delete cascade,
  endpoint text not null unique, p256dh text not null, auth text not null, criado_em timestamptz not null default now());
