import Link from "next/link";
import { q } from "@/lib/db";
import { exigirSuper } from "@/lib/auth";
import { FormAcao, Campo } from "@/components/FormAcao";
import { BotaoAcao } from "@/components/Botoes";
import { Logo } from "@/components/Logo";
import { ToastProvider } from "@/components/Toast";
import { usoDaEmpresa, saude } from "@/lib/central";
import { criarEmpresa, criarAcesso, resetarSenha, removerAcesso, alternarEmpresa, entrarNaEmpresa } from "./actions";
import { sair } from "../login/actions";

export const dynamic = "force-dynamic";

type E = { id: number; nome: string; ativa: boolean; usuarios: number };
type U = { id: number; nome: string; email: string; papel: string; empresa_id: number | null; empresa: string | null; troca_senha: boolean };

export default async function Admin() {
  const eu = await exigirSuper();
  const [empresas, usuarios] = await Promise.all([
    q<E>("select e.id, e.nome, e.ativa, (select count(*)::int from usuarios u where u.empresa_id=e.id) usuarios from empresas e order by e.nome"),
    q<U>("select u.id, u.nome, u.email, u.papel, u.empresa_id, e.nome empresa, u.troca_senha from usuarios u left join empresas e on e.id=u.empresa_id order by e.nome nulls first, u.nome"),
  ]);
  const PAPEL: Record<string, string> = { super: "Admin geral", admin: "Edita", leitor: "Só vê" };
  const usos = new Map((await Promise.all(empresas.filter((e) => e.ativa).map((e) => usoDaEmpresa(e.id)))).map((u) => [u.empresa_id, u]));
  const ativas = [...usos.values()].filter((u) => saude(u).nivel === "ativa").length;
  const COR = { ativa: "bg-pago-bg text-pago", esfriando: "bg-aco-claro text-tinta", parada: "bg-atraso-bg text-atraso", nova: "bg-linha text-tinta2" } as const;
  return (
    <ToastProvider>
    <div className="min-h-dvh">
      <header className="flex items-center justify-between bg-tinta px-5 py-4 text-cal">
        <Logo claro />
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden sm:inline">{eu.nome} · admin geral</span>
          <Link href="/trocar-senha" className="underline-offset-4 hover:underline">Trocar senha</Link>
          <form action={sair}><button className="text-cal/70 hover:text-cal">Sair</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-8 p-5 md:p-8">
        <section>
          <div className="rotulo">Central</div>
          <h1 className="titulo-tela mt-1">Como os donos estão usando</h1>
          <p className="mt-1 text-tinta2">{empresas.length} empresa(s) · {ativas} usaram nos últimos 7 dias. Aqui aparecem só contagens de uso, nunca dados de inquilinos.</p>
          <div className="mt-4 space-y-3">
            {empresas.length === 0 && <div className="card text-tinta2">Nenhuma empresa ainda. Crie a primeira abaixo.</div>}
            {empresas.map((e) => {
              const u = usos.get(e.id); const sd = u ? saude(u) : null;
              return (
                <article key={e.id} className="card !p-4 space-y-4">
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-medium">{e.nome}</h3>
                      <p className="text-meta text-tinta2">{e.usuarios} acesso(s){u?.ultimo_acesso && ` · último login ${new Date(u.ultimo_acesso).toLocaleDateString("pt-BR")}`}</p>
                    </div>
                    {sd ? <span className={`badge shrink-0 ${COR[sd.nivel]}`}>{sd.texto}</span> : <span className="badge shrink-0 bg-linha text-tinta2">Desativada</span>}
                  </header>
                  {u && (
                    <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-linha lg:grid-cols-6">
                      {[["Pagas", `${u.pagas}/${u.cobrancas}`], ["Atrasadas", String(u.atrasadas)], ["Ocupação", `${u.ocupadas}/${u.kitnets}`],
                        ["Ações 7d", String(u.acoes7)], ["Baixas 30d", String(u.baixas30)], ["Até a baixa", u.dias_baixa == null ? "—" : String(u.dias_baixa)]].map(([t, v]) => (
                        <div key={t} className="bg-white px-3 py-2.5"><dt className="rotulo truncate">{t}</dt><dd className="mono mt-0.5 text-[17px]">{v}</dd></div>
                      ))}
                    </dl>
                  )}
                  {e.ativa && (
                    <details className="group rounded-xl border border-borda">
                      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 font-medium">
                        {e.usuarios === 0 ? "Dar o primeiro acesso" : "Dar mais um acesso"}<span className="text-tinta2 transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <div className="border-t border-linha p-3">
                        <FormAcao action={criarAcesso} botao="Criar acesso">
                          <input type="hidden" name="empresa_id" value={e.id} />
                          <input type="hidden" name="papel" value="admin" />
                          <div className="grid gap-3 sm:grid-cols-3">
                            <Campo label="Nome"><input className="input" name="nome" required autoComplete="off" /></Campo>
                            <Campo label="E-mail"><input className="input" type="email" name="email" required autoComplete="off" autoCapitalize="none" inputMode="email" /></Campo>
                            <Campo label="Senha provisória"><input className="input mono" name="senha" minLength={6} required defaultValue={String(100000 + ((e.id * 7919 + Date.now()) % 900000))} autoComplete="off" /></Campo>
                          </div>
                          <p className="text-meta text-tinta2">A pessoa entra com essa senha e troca no primeiro login.</p>
                        </FormAcao>
                      </div>
                    </details>
                  )}
                  <footer className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                    {e.ativa && <BotaoAcao className="btn-ghost w-full sm:w-auto" acao={entrarNaEmpresa.bind(null, e.id)}>Entrar</BotaoAcao>}
                    <BotaoAcao className={`btn-ghost w-full sm:w-auto ${e.ativa ? "" : "col-span-2"}`} acao={alternarEmpresa.bind(null, e.id)} confirmar={e.ativa ? `Desativar ${e.nome}? Os acessos dela param de funcionar.` : undefined}>{e.ativa ? "Desativar" : "Reativar"}</BotaoAcao>
                  </footer>
                </article>
              );
            })}
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="titulo-secao">Nova empresa</h2>
          <FormAcao action={criarEmpresa} botao="Criar empresa" limpar>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo label="Nome da empresa"><input className="input" name="nome" placeholder="Ex.: Kitnets da Rua 7" required /></Campo>
              <Campo label="Nome da locadora (vai no contrato)"><input className="input" name="locadora" placeholder="Opcional" /></Campo>
            </div>
            <p className="text-meta text-tinta2">Primeiro acesso da empresa (opcional): a pessoa troca a senha no primeiro login.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo label="Nome"><input className="input" name="adm_nome" /></Campo>
              <Campo label="E-mail"><input className="input" type="email" name="adm_email" /></Campo>
              <Campo label="Senha provisória"><input className="input" name="adm_senha" minLength={6} /></Campo>
            </div>
          </FormAcao>
        </section>

        <section className="space-y-4">
          <h2 className="titulo-secao">Acessos</h2>
          <div className="divide-y divide-linha rounded-[20px] border border-borda bg-white">
            {usuarios.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-48 flex-1">
                  <div className="font-medium">{u.nome}</div>
                  <div className="text-meta text-tinta2">{u.email} · {PAPEL[u.papel]} · {u.empresa ?? "todas as empresas"}{u.troca_senha && " · aguardando troca de senha"}</div>
                </div>
                {u.id !== eu.id && (
                  <>
                    <details className="relative">
                      <summary className="btn-ghost cursor-pointer list-none">Nova senha</summary>
                      <div className="absolute right-0 z-10 mt-2 w-72 rounded-[20px] border border-borda bg-white p-3 shadow-[0_8px_24px_rgba(22,23,27,.12)]">
                        <FormAcao action={resetarSenha} botao="Redefinir">
                          <input type="hidden" name="id" value={u.id} />
                          <Campo label="Senha provisória"><input className="input" name="senha" minLength={6} required /></Campo>
                        </FormAcao>
                      </div>
                    </details>
                    <BotaoAcao className="btn-danger" acao={removerAcesso.bind(null, u.id)} confirmar={`Remover o acesso de ${u.nome}?`}>Remover</BotaoAcao>
                  </>
                )}
              </div>
            ))}
          </div>
          {empresas.length > 0 && (
            <div className="card">
              <h3 className="mb-3 font-medium">Novo acesso</h3>
              <FormAcao action={criarAcesso} botao="Criar acesso" limpar>
                <div className="grid gap-3 sm:grid-cols-5">
                  <Campo label="Empresa"><select className="input" name="empresa_id">{empresas.filter((e) => e.ativa).map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></Campo>
                  <Campo label="Nome"><input className="input" name="nome" required /></Campo>
                  <Campo label="E-mail"><input className="input" type="email" name="email" required /></Campo>
                  <Campo label="Senha provisória"><input className="input" name="senha" minLength={6} required /></Campo>
                  <Campo label="Permissão"><select className="input" name="papel"><option value="admin">Edita</option><option value="leitor">Só vê</option></select></Campo>
                </div>
              </FormAcao>
            </div>
          )}
        </section>
      </main>
    </div>
    </ToastProvider>
  );
}
