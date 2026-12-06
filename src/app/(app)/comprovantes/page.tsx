import { q } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { getConfig } from "@/lib/dados";
import { brl, dataBR, hojeISO, competenciaBR } from "@/lib/format";
import { tipoPorId } from "@/lib/comprovantes";
import { GeradorComprovante, BaixarDeNovo } from "@/components/GeradorComprovante";
import { BotaoAcao } from "@/components/Botoes";
import { excluirComprovante } from "../actions";

type Inq = { id: number; nome: string; cpf: string | null; telefone: string; kitnet: string | null; data_inicio: string | null; data_saida: string | null; valor: string | null };
type H = { id: number; tipo: string; numero: number; valor: string | null; data: string; inquilino: string | null; dados: Record<string, unknown> };

export default async function Comprovantes() {
  const u = await exigirUsuario();
  const [cfg, inquilinos, hist] = await Promise.all([
    getConfig(),
    q<Inq>(`select distinct on (i.id) i.id, i.nome, i.cpf, i.telefone, k.nome kitnet, c.data_inicio::text, c.data_saida::text, c.valor_aluguel valor
      from inquilinos i left join contratos c on c.inquilino_id=i.id left join kitnets k on k.id=c.kitnet_id
      order by i.id, (c.status='ativo') desc, c.data_inicio desc`),
    q<H>(`select c.id, c.tipo, c.numero, c.valor, c.data::text, i.nome inquilino, c.dados from comprovantes c left join inquilinos i on i.id=c.inquilino_id order by c.numero desc limit 50`),
  ]);
  inquilinos.sort((a, b) => a.nome.localeCompare(b.nome));
  const base = { locadora: cfg.locadora_nome, locadora_cpf: cfg.locadora_cpf, endereco: cfg.endereco_imovel, cidade: cfg.cidade_assinatura };
  const hoje = hojeISO();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="titulo-tela">Comprovantes</h1>
        <p className="text-tinta2">Recibos e declarações numerados. O texto é montado com os dados do cadastro.</p>
      </div>
      {podeEditar(u) ? <GeradorComprovante inquilinos={inquilinos} base={base} hoje={hoje} mesAtual={competenciaBR(hoje)} /> : <p className="card text-tinta2">Seu acesso é só de leitura.</p>}
      <section className="card">
        <h2 className="titulo-secao mb-2 flex items-center gap-2">Emitidos <span className="contagem">{hist.length}</span></h2>
        {hist.length === 0 && <p className="py-4 text-tinta2">Nenhum documento emitido ainda. Os comprovantes de aluguel também podem ser baixados direto em Cobranças.</p>}
        {hist.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center gap-3 border-b border-linha py-3 last:border-0">
            <span className="mono w-14 text-tinta2">{String(h.numero).padStart(4, "0")}</span>
            <div className="min-w-40 flex-1">
              <div className="font-semibold">{tipoPorId(h.tipo).nome}</div>
              <div className="text-meta text-tinta2">{h.inquilino ?? "—"} · {dataBR(h.data)}</div>
            </div>
            {h.valor && <div className="font-bold tabular-nums">{brl(h.valor)}</div>}
            <BaixarDeNovo c={h} base={base} />
            {podeEditar(u) && <BotaoAcao className="btn-ghost" acao={excluirComprovante.bind(null, h.id)} confirmar={`Excluir o documento Nº ${h.numero}?`}>Excluir</BotaoAcao>}
          </div>
        ))}
      </section>
    </div>
  );
}
