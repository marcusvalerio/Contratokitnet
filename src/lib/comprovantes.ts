// Tipos de comprovante e o texto de cada um. Usado na tela e no PDF.
import { brl, dataBR, valorExtenso } from "./format";

export type DadosComp = {
  locadora: string; locadora_cpf: string; endereco: string; cidade: string;
  inquilino: string; cpf: string; kitnet: string;
  valor: number; data: string; referente: string; forma: string; obs: string;
  data_inicio: string; data_saida: string; descontos: number;
};

type Tipo = {
  id: string; nome: string; resumo: string;
  campos: ("valor" | "referente" | "forma" | "data_inicio" | "data_saida" | "descontos")[];
  titulo: string;
  texto: (d: DadosComp) => string;
};

const v = (n: number) => `${brl(n)} (${valorExtenso(n)})`;
const quem = (d: DadosComp) => `${d.inquilino.toUpperCase()}${d.cpf ? `, CPF ${d.cpf}` : ""}`;
const imovel = (d: DadosComp) => `${d.kitnet}, situada na ${d.endereco}`;

export const TIPOS: Tipo[] = [
  { id: "aluguel", nome: "Recibo de aluguel", resumo: "Pagamento de um mês de aluguel", campos: ["valor", "referente", "forma"], titulo: "RECIBO DE ALUGUEL",
    texto: (d) => `Recebi de ${quem(d)} a importância de ${v(d.valor)}, referente ao aluguel de ${d.referente || "____"} do imóvel ${imovel(d)}, pago via ${d.forma}. Dou plena e geral quitação do valor acima.` },
  { id: "fianca", nome: "Recibo de taxa fiança", resumo: "Taxa de garantia paga na entrada", campos: ["valor", "forma"], titulo: "RECIBO DE TAXA FIANÇA",
    texto: (d) => `Recebi de ${quem(d)} a importância de ${v(d.valor)}, referente à taxa fiança (garantia locatícia) do imóvel ${imovel(d)}, paga via ${d.forma}, conforme previsto no contrato de locação.` },
  { id: "devolucao", nome: "Devolução de caução", resumo: "Valor devolvido na saída do inquilino", campos: ["valor", "descontos", "forma"], titulo: "RECIBO DE DEVOLUÇÃO DE CAUÇÃO",
    texto: (d) => `Eu, ${quem(d)}, declaro ter recebido de ${d.locadora} a importância de ${v(d.valor)} a título de devolução de caução referente ao imóvel ${imovel(d)}${d.descontos ? `, já descontado o valor de ${brl(d.descontos)} referente a ${d.obs || "reparos e pendências"}` : ""}, paga via ${d.forma}.` },
  { id: "chaves", nome: "Termo de entrega de chaves", resumo: "Registro da saída e devolução das chaves", campos: ["data_saida"], titulo: "TERMO DE ENTREGA DE CHAVES",
    texto: (d) => `Declaro que nesta data ${dataBR(d.data_saida || d.data)} recebi de ${quem(d)} as chaves do imóvel ${imovel(d)}, encerrando a posse do imóvel pelo(a) locatário(a). A vistoria de saída será realizada conforme o contrato de locação, ficando eventuais danos sob responsabilidade do(a) locatário(a).` },
  { id: "quitacao", nome: "Declaração de quitação", resumo: "Nada consta: inquilino sem débitos", campos: ["referente"], titulo: "DECLARAÇÃO DE QUITAÇÃO",
    texto: (d) => `Declaro, para os devidos fins, que ${quem(d)}, locatário(a) do imóvel ${imovel(d)}, não possui débitos de aluguel ou encargos junto a esta locadora ${d.referente ? `até ${d.referente}` : "até a presente data"}.` },
  { id: "residencia", nome: "Declaração de residência", resumo: "Comprova que o inquilino mora no endereço", campos: ["data_inicio"], titulo: "DECLARAÇÃO DE RESIDÊNCIA",
    texto: (d) => `Declaro, para os devidos fins, que ${quem(d)} reside no imóvel ${imovel(d)}, na condição de locatário(a)${d.data_inicio ? `, desde ${dataBR(d.data_inicio)}` : ""}. Por ser verdade, firmo a presente declaração.` },
  { id: "avulso", nome: "Recibo avulso", resumo: "Qualquer outro valor: conserto, multa, consumo extra", campos: ["valor", "referente", "forma"], titulo: "RECIBO",
    texto: (d) => `Recebi de ${quem(d)} a importância de ${v(d.valor)}, referente a ${d.referente || "____"}, relativo ao imóvel ${imovel(d)}, pago via ${d.forma}.` },
];

export const tipoPorId = (id: string) => TIPOS.find((t) => t.id === id) ?? TIPOS[0];
