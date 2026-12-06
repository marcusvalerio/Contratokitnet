-- Banca 1 e 2: pagamento parcial e estorno com histórico, registro de ações
-- (Central do admin), convite de cadastro e nome que aparece no Pix.
-- Durante o preenchimento inicial, o FORCE RLS é desligado e religado no fim.

alter table inquilinos add column if not exists nome_pix text;
alter table cobrancas add column if not exists valor_recebido numeric(10,2) not null default 0;

create table if not exists pagamentos (
  id serial primary key,
  empresa_id int not null references empresas(id) default nullif(current_setting('app.empresa', true), '')::int,
  cobranca_id int not null references cobrancas(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  forma text not null,
  pago_em date not null,
  observacao text,
  usuario_id int references usuarios(id) on delete set null,
  criado_em timestamptz not null default now(),
  estornado_em timestamptz);
create index if not exists pagamentos_cobranca on pagamentos(cobranca_id) where estornado_em is null;

create table if not exists eventos (
  id bigserial primary key,
  empresa_id int not null references empresas(id) default nullif(current_setting('app.empresa', true), '')::int,
  usuario_id int references usuarios(id) on delete set null,
  tipo text not null,
  ref int,
  criado_em timestamptz not null default now());
create index if not exists eventos_empresa_data on eventos(empresa_id, criado_em desc);

create table if not exists convites (
  id serial primary key,
  empresa_id int not null references empresas(id) default nullif(current_setting('app.empresa', true), '')::int,
  kitnet_id int not null references kitnets(id) on delete cascade,
  token_hash text not null unique,
  expira_em timestamptz not null,
  status text not null default 'aberto' check (status in ('aberto','recebido','aprovado','recusado','cancelado')),
  dados jsonb,
  aceite_em timestamptz,
  aceite_versao text,
  recebido_em timestamptz,
  criado_em timestamptz not null default now());

-- preenchimento a partir das cobranças pagas que já existem
alter table cobrancas no force row level security;
alter table pagamentos disable row level security;
insert into pagamentos (empresa_id, cobranca_id, valor, forma, pago_em, observacao)
  select b.empresa_id, b.id, coalesce(b.valor_pago, b.valor), coalesce(b.forma_pagamento, 'Pix'), coalesce(b.pago_em, b.vencimento), b.observacao
  from cobrancas b where b.status = 'pago' and not exists (select 1 from pagamentos p where p.cobranca_id = b.id);
update cobrancas set valor_recebido = coalesce(valor_pago, valor) where status = 'pago';
alter table cobrancas force row level security;

do $$ declare t text; begin
  foreach t in array array['pagamentos','eventos'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists por_empresa on %I', t);
    execute format('create policy por_empresa on %I using (empresa_id = nullif(current_setting(''app.empresa'', true), '''')::int) with check (empresa_id = nullif(current_setting(''app.empresa'', true), '''')::int)', t);
  end loop;
end $$;

-- Convite: a empresa vê os seus; a página pública só enxerga a linha do próprio token (app.convite = hash).
alter table convites enable row level security;
alter table convites force row level security;
drop policy if exists por_empresa_ou_token on convites;
create policy por_empresa_ou_token on convites
  using (empresa_id = nullif(current_setting('app.empresa', true), '')::int or token_hash = nullif(current_setting('app.convite', true), ''))
  with check (empresa_id = nullif(current_setting('app.empresa', true), '')::int or token_hash = nullif(current_setting('app.convite', true), ''));

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'app') then
    grant select, insert, update, delete on pagamentos, eventos, convites to app;
    grant usage, select on all sequences in schema public to app;
  end if;
end $$;
