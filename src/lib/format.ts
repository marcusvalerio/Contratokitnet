export const brl = (v: number | string | null | undefined) =>
  Number(v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "2026-12-06" -> "06/12/2026" */
export function dataBR(s?: string | null) {
  if (!s) return "—";
  const [y, m, d] = s.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
export function competenciaBR(s: string) {
  const [y, m] = s.split("-");
  return `${MESES[Number(m) - 1]}/${y}`;
}
export function mesCurto(s: string) {
  const [y, m] = s.split("-");
  return `${MESES[Number(m) - 1].slice(0, 3)}/${y.slice(2)}`;
}

export function hojeISO() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

export function diasEntre(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}

export const soDigitos = (s?: string | null) => (s ?? "").replace(/\D/g, "");

export function mascCPF(v: string) {
  v = soDigitos(v).slice(0, 11);
  return v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
export function mascTel(v: string) {
  v = soDigitos(v).slice(0, 11);
  if (v.length > 10) return v.replace(/^(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (v.length > 6) return v.replace(/^(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
  if (v.length > 2) return v.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
  return v;
}

/** Valor por extenso em reais. */
export function valorExtenso(valor: number) {
  const u = ["","um","dois","três","quatro","cinco","seis","sete","oito","nove","dez","onze","doze","treze","quatorze","quinze","dezesseis","dezessete","dezoito","dezenove"];
  const d = ["","","vinte","trinta","quarenta","cinquenta","sessenta","setenta","oitenta","noventa"];
  const c = ["","cento","duzentos","trezentos","quatrocentos","quinhentos","seiscentos","setecentos","oitocentos","novecentos"];
  const ate999 = (n: number): string => {
    if (n === 0) return "";
    if (n === 100) return "cem";
    const p: string[] = [];
    if (n >= 100) { p.push(c[Math.floor(n / 100)]); n %= 100; }
    if (n >= 20) { p.push(d[Math.floor(n / 10)]); n %= 10; if (n) p.push(u[n]); }
    else if (n > 0) p.push(u[n]);
    return p.join(" e ");
  };
  const inteiro = (n: number): string => {
    if (n === 0) return "zero";
    const mil = Math.floor(n / 1000), resto = n % 1000;
    const partes: string[] = [];
    if (mil) partes.push(mil === 1 ? "mil" : ate999(mil) + " mil");
    if (resto) partes.push(ate999(resto));
    return partes.join(resto && (resto < 100 || resto % 100 === 0) ? " e " : " ");
  };
  const reais = Math.floor(valor), cent = Math.round((valor - reais) * 100);
  let s = inteiro(reais) + (reais === 1 ? " real" : " reais");
  if (cent) s += " e " + inteiro(cent) + (cent === 1 ? " centavo" : " centavos");
  return s;
}
