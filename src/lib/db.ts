import { AsyncLocalStorage } from "node:async_hooks";
import { neon } from "@neondatabase/serverless";

/**
 * Isolamento multiempresa: toda consulta roda numa transação que define
 * app.empresa; as políticas RLS do banco (db/migracao-003-rls.sql) filtram
 * as linhas. A empresa vem da sessão ou de escopo.run(id, fn) (cron, admin).
 */
export const escopo = new AsyncLocalStorage<number | null>();
/** Página pública de convite: enxerga só a linha do convite com este hash (política em migracao-004). */
export const escopoConvite = new AsyncLocalStorage<string>();

type Ctx = { e: number | null; c: string };
type Exec = (ctx: Ctx, text: string, params: unknown[]) => Promise<unknown[]>;
let exec: Exec | null = null;

function client(): Exec {
  if (exec) return exec;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  const setar = "select set_config('app.empresa', $1, true), set_config('app.convite', $2, true)";
  const args = (x: Ctx) => [x.e == null ? "" : String(x.e), x.c];
  if (/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
    // Desenvolvimento com Postgres local (driver TCP comum).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg");
    const pool = new Pool({ connectionString: url });
    exec = async (x, t, p) => {
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query(setar, args(x));
        const r = await c.query(t, p);
        await c.query("commit");
        return r.rows;
      } catch (err) { await c.query("rollback"); throw err; } finally { c.release(); }
    };
  } else {
    const sql = neon(url);
    exec = async (x, t, p) => {
      const [, r] = await sql.transaction([sql.query(setar, args(x)), sql.query(t, p)]);
      return r as unknown[];
    };
  }
  return exec;
}

async function empresaAtual(): Promise<number | null> {
  if (escopoConvite.getStore()) return escopo.getStore() ?? null;
  const s = escopo.getStore();
  if (s !== undefined) return s;
  try {
    const { sessao } = await import("./auth");
    return (await sessao())?.empresa_id ?? null;
  } catch { return null; }
}

/** Consulta parametrizada: q("select * from x where id = $1", [id]) */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await client()({ e: await empresaAtual(), c: escopoConvite.getStore() ?? "" }, text, params)) as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const r = await q<T>(text, params);
  return r[0] ?? null;
}

/** Data de hoje no fuso de São Paulo, usada em todo SQL. */
export const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";
