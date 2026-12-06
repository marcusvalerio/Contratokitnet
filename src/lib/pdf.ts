// Geração de PDFs no navegador (portado do index.html original).
import { jsPDF } from "jspdf";
import { valorExtenso, dataBR, brl } from "./format";

export type DadosContrato = {
  locadora: { nome: string; cpf: string; telefone: string };
  endereco_imovel: string;
  inquilino: { nome: string; cpf: string | null; rg: string | null; telefone: string; contato_parente: string | null; endereco_anterior: string | null };
  kitnet: string; valor: number; dia: number; data_inicio: string; prazo_meses: number;
  taxa_fianca: number; taxa_situacao: string; taxa_data: string | null;
  local: string; multa_percent: number;
};

const VERDE: [number, number, number] = [22, 23, 27];
const fmtValor = (v: number) => `${brl(v)} (${valorExtenso(v)})`;

export function contratoPDF(d: DadosContrato): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const mL = 20, mR = 20, larg = 210 - mL - mR;
  let y = 26;
  doc.setFillColor(...VERDE); doc.rect(0, 0, 210, 14, "F");
  doc.setTextColor(255, 255, 255); doc.setFontSize(10); doc.setFont("helvetica", "bold");
  doc.text("CONTRATO DE LOCAÇÃO RESIDENCIAL – KITNET", 105, 9, { align: "center" });
  doc.setTextColor(30, 30, 30);
  const titulo = (t: string) => { doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.setTextColor(...VERDE); doc.text(t, mL, y); y += 5; doc.setTextColor(30, 30, 30); doc.setFont("helvetica", "normal"); doc.setFontSize(10); };
  const linha = (l: string, v: string) => { doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.text(l, mL, y); doc.setFont("helvetica", "normal"); doc.text(v, mL + doc.getTextWidth(l) + 2, y); y += 6.5; };
  const bloco = (t: string) => { doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); const ls = doc.splitTextToSize(t, larg); if (y + ls.length * 5 > 280) { doc.addPage(); y = 20; } doc.text(ls, mL, y); y += ls.length * 5 + 2; };
  const sep = () => { doc.setDrawColor(180, 180, 180); doc.line(mL, y, 210 - mR, y); y += 4; };
  const i = d.inquilino;
  const nome = i.nome.toUpperCase();

  titulo("LOCADORA"); linha("Nome:", d.locadora.nome); linha("CPF:", d.locadora.cpf); linha("Contato:", d.locadora.telefone); sep();
  titulo("LOCATÁRIO(A)"); linha("Nome:", nome);
  linha("CPF:", `${i.cpf || "—"}      RG: ${i.rg || "—"}`);
  linha("Telefone:", `${i.telefone}   Contato de parente: ${i.contato_parente || "—"}`);
  linha("Endereço anterior:", i.endereco_anterior || "—"); sep();
  titulo("IMÓVEL"); bloco(`Kitnet: ${d.kitnet}\nLocalizada na ${d.endereco_imovel}.`); sep();
  titulo("CONDIÇÕES FINANCEIRAS");
  linha("Valor do aluguel:", fmtValor(d.valor)); linha("Vencimento:", `Todo dia ${d.dia} de cada mês`); linha("Início da locação:", dataBR(d.data_inicio)); sep();

  const vt = fmtValor(d.taxa_fianca);
  const garantia = "\n\nEsta taxa possui caráter de garantia locatícia, não sendo considerada adiantamento de aluguel, sendo não reembolsável em qualquer hipótese.";
  const textoTaxa = d.taxa_situacao === "pago"
    ? `A taxa fiança no valor de ${vt} foi paga no ato da assinatura deste contrato, quitando integralmente a obrigação do(a) LOCATÁRIO(A).${garantia}`
    : d.taxa_situacao === "primeiro_aluguel"
      ? `A taxa fiança no valor de ${vt} será paga pelo(a) LOCATÁRIO(A) juntamente com o pagamento do primeiro aluguel, devendo ser quitada impreterivelmente até a data de vencimento do primeiro mês de locação.${garantia}`
      : `A taxa fiança no valor de ${vt} deverá ser paga pelo(a) LOCATÁRIO(A) até o dia ${dataBR(d.taxa_data)}, data acordada entre as partes. O não pagamento até essa data constituirá inadimplência.${garantia}`;
  const prazoExt = `${d.prazo_meses} (${valorExtenso(d.prazo_meses).replace(/ reais?$/, "")})`;

  const clausulas: [string, string][] = [
    ["1. OBJETO DA LOCAÇÃO", "O presente contrato tem por objeto a locação residencial da kitnet descrita acima, incluindo suas áreas internas e uso compartilhado de áreas externas, quando houver."],
    ["2. PRAZO DA LOCAÇÃO", `Prazo mínimo de ${prazoExt} meses. Após esse período, a locação será renovada automaticamente por prazo indeterminado, podendo ser rescindida por qualquer das partes mediante aviso prévio.`],
    ["3. PAGAMENTO", `O aluguel deverá ser pago até a data estipulada. O não pagamento na data correta acarretará, a partir do dia seguinte, a incidência de multa de ${d.multa_percent}% sobre o valor do aluguel, acrescida de juros diários até a quitação.\n\nA entrega das chaves somente ocorrerá após o pagamento do primeiro aluguel e da taxa fiança prevista neste contrato.`],
    ["3.1. TAXA FIANÇA", textoTaxa],
    ["4. ÁGUA E LUZ", "Estão inclusos no valor da locação, desde que utilizados de forma consciente. O uso excessivo poderá gerar cobrança adicional."],
    ["5. REGRAS DO IMÓVEL", "• Proibido sublocar ou dividir o imóvel sem autorização da locadora.\n• Proibido alterar estrutura, paredes, instalações hidráulicas ou elétricas.\n• Proibido barulho após 22h.\n• Proibido o uso de drogas ilícitas dentro do imóvel.\n• Proibido manter animais sem autorização prévia da locadora."],
    ["6. MANUTENÇÃO E ZELO", "O locatário deverá comunicar imediatamente qualquer problema no imóvel. Danos causados por mau uso serão de responsabilidade do locatário."],
    ["7. VISTORIA DE ENTRADA E SAÍDA", "Será realizada vistoria com registro fotográfico no início e no término da locação. O imóvel deverá ser devolvido limpo, sem danos e sem lixo."],
    ["8. RESCISÃO POR INADIMPLÊNCIA", "O atraso no pagamento do aluguel por período superior a 15 (quinze) dias, sem retorno ou justificativa por parte do(a) LOCATÁRIO(A), autoriza a LOCADORA a iniciar o processo de desocupação do imóvel."],
    ["9. VENDA DO IMÓVEL", "Em caso de venda do imóvel durante a vigência deste contrato, o(a) LOCATÁRIO(A) compromete-se a desocupar a kitnet no prazo de 30 (trinta) dias, contados a partir da comunicação formal da LOCADORA, não sendo devida qualquer indenização, abatimento ou multa rescisória."],
    ["10. ASSINATURA DIGITAL", "As partes reconhecem como válida e eficaz a assinatura eletrônica deste contrato, realizada por meio da plataforma Autentique, produzindo os mesmos efeitos jurídicos da assinatura manuscrita, nos termos da legislação brasileira vigente."],
  ];
  for (const [t, x] of clausulas) { if (y > 250) { doc.addPage(); y = 20; } titulo(t); bloco(x); y += 2; }
  if (y > 230) { doc.addPage(); y = 20; }
  y += 6; sep();
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
  doc.text(`Local e data: ${d.local}, ${dataBR(d.data_inicio)}`, mL, y); y += 14;
  doc.line(mL, y, mL + 70, y); doc.line(210 - mR - 70, y, 210 - mR, y); y += 5;
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5);
  doc.text(`LOCADORA – ${d.locadora.nome}`, mL, y);
  doc.text(doc.splitTextToSize(`LOCATÁRIO(A) – ${nome}`, 70), 210 - mR - 70, y); y += 14;
  doc.setFont("helvetica", "italic"); doc.setFontSize(7.5); doc.setTextColor(150, 150, 150);
  doc.text(`Documento gerado em ${new Date().toLocaleDateString("pt-BR")}`, 105, y, { align: "center" });
  return doc;
}

export type DadosRecibo = { locadora: string; inquilino: string; kitnet: string; referente: string; valor: number; forma: string; data: string; obs?: string | null; endereco: string };

export function reciboPDF(d: DadosRecibo): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const mL = 25, larg = 160;
  doc.setFillColor(...VERDE); doc.rect(0, 0, 210, 40, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(16);
  doc.text("COMPROVANTE DE PAGAMENTO", 105, 16, { align: "center" });
  doc.setFontSize(9); doc.setFont("helvetica", "normal");
  doc.text(`Kitnets Beth · ${d.endereco.split(",").slice(0, 1).join("")}`, 105, 25, { align: "center" });
  doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")}`, 105, 33, { align: "center" });
  let y = 56;
  doc.setTextColor(30, 30, 30); doc.setFillColor(247, 245, 240); doc.setDrawColor(82, 183, 136); doc.setLineWidth(0.5);
  doc.roundedRect(mL, y - 6, larg, d.obs ? 100 : 90, 4, 4, "FD"); y += 4;
  const campo = (l: string, v: string, dest?: boolean) => {
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(100, 100, 100); doc.text(l.toUpperCase(), mL + 8, y); y += 5;
    if (dest) { doc.setFontSize(14); doc.setTextColor(...VERDE); } else { doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(30, 30, 30); }
    doc.text(doc.splitTextToSize(v, larg - 16), mL + 8, y); doc.setTextColor(30, 30, 30); y += dest ? 10 : 8;
  };
  campo("Locatário", d.inquilino.toUpperCase()); campo("Imóvel / Kitnet", d.kitnet); campo("Referente a", d.referente);
  campo("Valor pago", fmtValor(d.valor), true); campo("Forma de pagamento", d.forma); campo("Data do pagamento", dataBR(d.data));
  if (d.obs) campo("Observação", d.obs);
  y += 14; doc.setDrawColor(150, 150, 150); doc.line(mL, y, mL + 80, y); y += 5;
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(100, 100, 100);
  doc.text(`Assinatura da Locadora – ${d.locadora}`, mL, y); y += 20;
  doc.setFont("helvetica", "italic"); doc.setFontSize(7.5); doc.setTextColor(170, 170, 170);
  doc.text("Este comprovante é um documento de quitação do valor acima especificado. Guarde para sua segurança.", 105, y, { align: "center" });
  return doc;
}

export const nomeArquivo = (tipo: string, nome: string, data: string) => `${tipo}_${nome.split(" ")[0]}_${dataBR(data).replace(/\//g, "-")}.pdf`;

/** Comprovante genérico (recibos e declarações) — sem logo, só os dados da locadora. */
export function documentoPDF(titulo: string, texto: string, numero: number, d: { locadora: string; locadora_cpf: string; cidade: string; data: string; inquilino: string; obs?: string; assinaInquilino?: boolean }): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const mL = 25, larg = 160;
  doc.setDrawColor(22, 23, 27); doc.setLineWidth(0.8); doc.line(mL, 22, mL + larg, 22);
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(22, 23, 27);
  doc.text(titulo, mL, 34);
  doc.setFont("courier", "bold"); doc.setFontSize(11);
  doc.text(`Nº ${String(numero).padStart(4, "0")}`, mL + larg, 34, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(91, 93, 102);
  doc.text(`${d.locadora}${d.locadora_cpf ? ` · CPF ${d.locadora_cpf}` : ""}`, mL, 41);
  doc.setLineWidth(0.2); doc.line(mL, 46, mL + larg, 46);
  doc.setFontSize(12); doc.setTextColor(22, 23, 27);
  const ls = doc.splitTextToSize(texto, larg);
  doc.text(ls, mL, 60, { lineHeightFactor: 1.6 });
  let y = 60 + ls.length * 7.7 + 6;
  if (d.obs) { doc.setFontSize(10); doc.setTextColor(91, 93, 102); const o = doc.splitTextToSize(`Observação: ${d.obs}`, larg); doc.text(o, mL, y); y += o.length * 5 + 6; }
  doc.setFontSize(11); doc.setTextColor(22, 23, 27);
  doc.text(`${d.cidade}, ${dataBR(d.data)}.`, mL, y + 8);
  y += 34;
  const assin = (x: number, nome: string, papel: string) => { doc.line(x, y, x + 72, y); doc.setFontSize(9); doc.text(nome, x, y + 5); doc.setTextColor(91, 93, 102); doc.text(papel, x, y + 10); doc.setTextColor(22, 23, 27); };
  assin(mL, d.locadora, "Locadora");
  if (d.assinaInquilino) assin(mL + 88, d.inquilino.toUpperCase(), "Locatário(a)");
  doc.setFont("helvetica", "italic"); doc.setFontSize(7.5); doc.setTextColor(150, 150, 150);
  doc.text(`Documento Nº ${String(numero).padStart(4, "0")} emitido em ${new Date().toLocaleDateString("pt-BR")}.`, 105, 285, { align: "center" });
  return doc;
}
