-- Empresas novas não herdam nome nem cidade de outra pessoa.
alter table configuracoes alter column locadora_nome set default '';
alter table configuracoes alter column cidade_assinatura set default '';
update configuracoes c set locadora_nome='', cidade_assinatura='' where locadora_nome='Elizabeth Pacheco da Silva'
  and not exists (select 1 from kitnets k where k.empresa_id=c.empresa_id);
