/** Lê os dados do app antigo (index.html), que ficam no navegador do celular (localStorage).
 *  Só roda no aparelho dela: nada sai do celular até ela confirmar no onboarding. */
export type Legado = { nome: string; kitnet: number | null; valor: number; dia: number; ativo: boolean; ultimo: string };
const K_KIT = "kitnets_beth_lista", K_HIST = "kitnets_beth_historico", K_REC = "gk-legado";

type Hist = { tipo: "contrato" | "comprovante"; dados: { nome?: string; kitnet?: string; valor?: string; periodo?: string }; data?: string };
const valorBr = (v = "") => Number(v.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
const numKit = (k = "") => { const m = k.match(/\d+/); return m ? Number(m[0]) : null; };
const dataBr = (s = "") => { const m = s.match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
const chave = (n: string) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, " ");

/** Recebe dados vindos por link (#importar=...) do app antigo hospedado em outro endereço. */
export function receberDoLink() {
  const m = location.hash.match(/importar=([^&]+)/); if (!m) return;
  try {
    const json = decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))));
    const d = JSON.parse(json) as { kitnets?: unknown; historico?: unknown };
    localStorage.setItem(K_REC, JSON.stringify(d));
  } catch { /* link quebrado: ignora */ }
  history.replaceState(null, "", location.pathname);
}

export function lerLegado(): { kitnets: number; pessoas: Legado[] } {
  let kits: string[] = [], hist: Hist[] = [];
  try { kits = JSON.parse(localStorage.getItem(K_KIT) || "[]"); hist = JSON.parse(localStorage.getItem(K_HIST) || "[]"); } catch { /* */ }
  try { const r = JSON.parse(localStorage.getItem(K_REC) || "null"); if (r) { kits = (r.kitnets as string[]) ?? kits; hist = (r.historico as Hist[]) ?? hist; } } catch { /* */ }
  if (!Array.isArray(hist)) hist = [];
  const pessoas = new Map<string, Legado>();
  const limite = Date.now() - 100 * 86_400_000; // pagou nos últimos ~3 meses = provavelmente ainda mora
  for (const h of hist) { // o histórico vem do mais novo para o mais antigo
    const nome = String(h?.dados?.nome ?? "").trim(); if (nome.length < 2) continue;
    const k = chave(nome), quando = dataBr(h.data) ?? dataBr(h.dados.periodo);
    const p = pessoas.get(k) ?? { nome, kitnet: null, valor: 0, dia: 10, ativo: false, ultimo: h.data?.slice(0, 10) ?? "" };
    if (p.kitnet == null) p.kitnet = numKit(h.dados.kitnet);
    if (!p.valor) p.valor = valorBr(h.dados.valor);
    if (h.tipo === "contrato") { const ini = dataBr(h.dados.periodo); if (ini) p.dia = Math.min(28, ini.getDate()); }
    if (h.tipo === "comprovante" && quando && quando.getTime() > limite) p.ativo = true;
    if (h.tipo === "contrato" && quando && quando.getTime() > Date.now() - 200 * 86_400_000) p.ativo = true;
    pessoas.set(k, p);
  }
  const maxKit = Math.max(0, ...kits.map((x) => numKit(String(x)) ?? 0), ...[...pessoas.values()].map((p) => p.kitnet ?? 0));
  return { kitnets: Math.max(Array.isArray(kits) ? kits.length : 0, maxKit), pessoas: [...pessoas.values()] };
}
