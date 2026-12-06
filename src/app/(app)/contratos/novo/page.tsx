import { q } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { getConfig } from "@/lib/dados";
import { hojeISO } from "@/lib/format";
import { FormContrato } from "@/components/FormContrato";

export default async function Novo({ searchParams }: { searchParams: Promise<{ inquilino?: string; kitnet?: string }> }) {
  await exigirAdmin();
  const { inquilino, kitnet } = await searchParams;
  const [inqs, kits, cfg] = await Promise.all([
    q<{ id: number; nome: string }>("select id, nome from inquilinos i where not exists (select 1 from contratos c where c.inquilino_id=i.id and c.status='ativo') order by nome"),
    q<{ id: number; nome: string; valor_sugerido: string | null }>("select id, nome, valor_sugerido from kitnets k where ativa and not exists (select 1 from contratos c where c.kitnet_id=k.id and c.status='ativo') order by nome"),
    getConfig(),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="titulo-tela">Novo contrato</h1>
      <FormContrato inquilinos={inqs} kitnets={kits} inquilinoId={inquilino ? Number(inquilino) : undefined} kitnetId={kitnet ? Number(kitnet) : undefined} hoje={hojeISO()} cidade={cfg.cidade_assinatura} />
    </div>
  );
}
