// Integração com a API v2 (GraphQL) da Autentique: https://docs.autentique.com.br/api
const URL_API = "https://api.autentique.com.br/v2/graphql";

export const autentiqueAtivo = () => Boolean(process.env.AUTENTIQUE_TOKEN);

type Signer = { email?: string; phone?: string; delivery_method?: string; action: "SIGN"; name?: string };
type Assinatura = { public_id: string; name: string | null; email: string | null; action: { name: string } | null; link: { short_link: string } | null; signed?: { created_at: string } | null; rejected?: { created_at: string } | null };

async function chamar<T>(body: BodyInit, json = false): Promise<T> {
  const r = await fetch(URL_API, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.AUTENTIQUE_TOKEN}`, ...(json ? { "Content-Type": "application/json" } : {}) },
    body,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.errors) throw new Error("Autentique: " + (j.errors?.[0]?.message ?? r.statusText));
  return j.data as T;
}

export async function enviarParaAssinatura(nome: string, pdf: Blob, signers: Signer[]) {
  const operations = {
    query: `mutation($document: DocumentInput!, $signers: [SignerInput!]!, $file: Upload!) {
      createDocument(document: $document, signers: $signers, file: $file) {
        id name signatures { public_id name email action { name } link { short_link } }
      } }`,
    variables: { document: { name }, signers, file: null },
  };
  const fd = new FormData();
  fd.append("operations", JSON.stringify(operations));
  fd.append("map", JSON.stringify({ file: ["variables.file"] }));
  fd.append("file", pdf, nome.replace(/[^\w.-]+/g, "_") + ".pdf");
  const d = await chamar<{ createDocument: { id: string; signatures: Assinatura[] } }>(fd);
  return d.createDocument;
}

export async function statusDocumento(id: string) {
  const d = await chamar<{ document: { id: string; signatures: Assinatura[]; files: { signed: string | null } | null } }>(JSON.stringify({
    query: `query($id: UUID!) { document(id: $id) {
      id files { signed }
      signatures { public_id name email action { name } link { short_link } signed { created_at } rejected { created_at } } } }`,
    variables: { id },
  }), true);
  const sig = d.document.signatures.filter((s) => s.action?.name?.toUpperCase().includes("SIGN"));
  const status = sig.some((s) => s.rejected) ? "recusado" : sig.length && sig.every((s) => s.signed) ? "assinado" : "aguardando";
  return { status, assinaturas: sig, pdfAssinado: d.document.files?.signed ?? null };
}

export function linkDeAssinatura(sigs: Assinatura[], excluirEmail?: string | null) {
  return sigs.find((s) => s.link?.short_link && s.email !== excluirEmail)?.link?.short_link ?? null;
}
