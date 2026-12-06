import { AsyncLocalStorage } from "node:async_hooks";
import { neon } from "@neondatabase/serverless";

/**
 * Isolamento multiempresa: toda consulta roda numa transação que define
 * app.empresa; as políticas RLS do banco (db/migracao-003-rls.sql) filtram
 * as linhas. A empresa vem da sessão ou de escopo.run(id, fn) (cron, admin).
 */
export const escopo = new AsyncLocalStorage<number | null>();

type Exec = (empresa: number | null, text: string, params: unknown[]) => Promise<unknown[]>;
let exec: Exec | null = null;

function client(): Exec {
  if (exec) return exec;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  const setar = "select set_config('app.empresa', $1, true)";
  if (/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
    // Desenvolvimento com Postgres local (driver TCP comum).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg");
    const pool = new Pool({ connectionString: url });
    exec = async (e, t, p) => {
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query(setar, [e == null ? "" : String(e)]);
        const r = await c.query(t, p);
        await c.query("commit");
        return r.rows;
      } catch (err) { await c.query("rollback"); throw err; } finally { c.release(); }
    };
  } else {
    const sql = neon(url);
    exec = async (e, t, p) => {
      const [, r] = await sql.transaction([sql.query(setar, [e == null ? "" : String(e)]), sql.query(t, p)]);
      return r as unknown[];
    };
  }
  return exec;
}

async function empresaAtual(): Promise<number | null> {
  const s = escopo.getStore();
  if (s !== undefined) return s;
  try {
    const { sessao } = await import("./auth");
    return (await sessao())?.empresa_id ?? null;
  } catch { return null; }
}

/** Consulta parametrizada: q("select * from x where id = $1", [id]) */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await client()(await empresaAtual(), text, params)) as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const r = await q<T>(text, params);
  return r[0] ?? null;
}

/** Data de hoje no fuso de São Paulo, usada em todo SQL. */
export const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";
