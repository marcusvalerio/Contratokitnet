-- Isolamento por empresa no próprio banco (Row Level Security).
-- O app define app.empresa em cada consulta; sem ela, nenhuma linha aparece.
do $$ declare t text; begin
  foreach t in array array['kitnets','inquilinos','contratos','cobrancas','configuracoes','comprovantes'] loop
    execute format('alter table %I alter column empresa_id set default nullif(current_setting(''app.empresa'', true), '''')::int', t);
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('create policy por_empresa on %I using (empresa_id = nullif(current_setting(''app.empresa'', true), '''')::int) with check (empresa_id = nullif(current_setting(''app.empresa'', true), '''')::int)', t);
  end loop;
end $$;
