import { q } from "@/lib/db";
import { exigirUsuario, podeEditar } from "@/lib/auth";
import { getConfig } from "@/lib/dados";
import { FormConfig, FormUsuario } from "@/components/FormConfig";
import { BotaoAcao } from "@/components/Botoes";
import { AtivarNotificacoes } from "@/components/AtivarNotificacoes";
import { removerUsuario } from "../actions";

export default async function Configuracoes() {
  const u = await exigirUsuario();
  const [cfg, usuarios] = await Promise.all([getConfig(), q<{ id: number; nome: string; email: string; papel: string }>("select id, nome, email, papel from usuarios where empresa_id=$1 order by id", [u.empresa_id])]);
  return (
    <div className="space-y-5">
      <h1 className="titulo-tela">Ajustes</h1>
      <section className="card flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="titulo-secao">Notificações neste aparelho</h2><p className="text-sm text-tinta2">Aviso diário às 9h com aluguéis vencendo e atrasados.</p></div>
        <AtivarNotificacoes />
      </section>
      {podeEditar(u) ? <FormConfig c={cfg as never} /> : <p className="card text-sm text-tinta2">Você tem acesso só de leitura.</p>}
      <section className="card space-y-4">
        <h2 className="titulo-secao">Acessos</h2>
        {usuarios.map((x) => (
          <div key={x.id} className="flex items-center justify-between border-b border-linha pb-2">
            <div><div className="font-medium">{x.nome}</div><div className="text-sm text-tinta2">{x.email} · {x.papel === "admin" ? "pode editar" : "só ver"}</div></div>
            {podeEditar(u) && x.id !== u.id && <BotaoAcao className="btn-danger px-3 py-1.5" acao={removerUsuario.bind(null, x.id)} confirmar={`Remover acesso de ${x.nome}?`}>Remover</BotaoAcao>}
          </div>
        ))}
        {podeEditar(u) && <FormUsuario />}
      </section>
    </div>
  );
}
