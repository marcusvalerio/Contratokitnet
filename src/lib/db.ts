import { neon } from "@neondatabase/serverless";

let _sql: ReturnType<typeof neon> | null = null;

function client() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL não configurada");
    _sql = neon(url);
  }
  return _sql;
}

/** Consulta parametrizada: q("select * from x where id = $1", [id]) */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await client().query(text, params)) as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const r = await q<T>(text, params);
  return r[0] ?? null;
}

/** Data de hoje no fuso de São Paulo, usada em todo SQL. */
export const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";
