-- Multiempresa + comprovantes + troca de senha obrigatória
create table empresas (id serial primary key, nome text not null, ativa boolean not null default true, criado_em timestamptz not null default now());
insert into empresas (nome) values ('Kitnets Beth');

alter table usuarios add column empresa_id int references empresas(id) on delete cascade;
alter table usuarios add column troca_senha boolean not null default false;
alter table usuarios drop constraint usuarios_papel_check;
alter table usuarios add constraint usuarios_papel_check check (papel in ('super','admin','leitor'));
update usuarios set empresa_id = 1 where papel <> 'super';

alter table configuracoes drop constraint configuracoes_id_check;
alter table configuracoes add column empresa_id int unique references empresas(id) on delete cascade;
update configuracoes set empresa_id = 1;
alter table configuracoes alter column empresa_id set not null;
create sequence configuracoes_id_seq owned by configuracoes.id;
select setval('configuracoes_id_seq', (select coalesce(max(id),1) from configuracoes));
alter table configuracoes alter column id set default nextval('configuracoes_id_seq');

alter table kitnets add column empresa_id int not null default 1 references empresas(id) on delete cascade;
alter table kitnets drop constraint kitnets_nome_key;
alter table kitnets add constraint kitnets_empresa_nome unique (empresa_id, nome);
alter table inquilinos add column empresa_id int not null default 1 references empresas(id) on delete cascade;
alter table contratos add column empresa_id int not null default 1 references empresas(id) on delete cascade;
alter table cobrancas add column empresa_id int not null default 1 references empresas(id) on delete cascade;
alter table kitnets alter column empresa_id drop default;
alter table inquilinos alter column empresa_id drop default;
alter table contratos alter column empresa_id drop default;
alter table cobrancas alter column empresa_id drop default;
create index on inquilinos(empresa_id); create index on contratos(empresa_id); create index on cobrancas(empresa_id, vencimento);

create table comprovantes (id serial primary key, empresa_id int not null references empresas(id) on delete cascade,
  tipo text not null, inquilino_id int references inquilinos(id) on delete set null, cobranca_id int references cobrancas(id) on delete set null,
  numero int not null, valor numeric(10,2), data date not null, dados jsonb not null default '{}', criado_por int references usuarios(id) on delete set null,
  criado_em timestamptz not null default now(), unique (empresa_id, numero));
