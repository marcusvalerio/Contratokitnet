import { neon } from "@neondatabase/serverless";

type Exec = (text: string, params: unknown[]) => Promise<unknown[]>;
let exec: Exec | null = null;

function client(): Exec {
  if (exec) return exec;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  if (/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
    // Desenvolvimento com Postgres local (driver TCP comum).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg");
    const pool = new Pool({ connectionString: url });
    exec = async (t, p) => (await pool.query(t, p)).rows;
  } else {
    const sql = neon(url);
    exec = (t, p) => sql.query(t, p) as Promise<unknown[]>;
  }
  return exec;
}

/** Consulta parametrizada: q("select * from x where id = $1", [id]) */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await client()(text, params)) as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const r = await q<T>(text, params);
  return r[0] ?? null;
}

/** Data de hoje no fuso de São Paulo, usada em todo SQL. */
export const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";
