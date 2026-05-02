/**
 * CNPJ utilities: formatting, validation, and CNAE lookup via BrasilAPI
 */

// CNAEs relacionados a food service
const ALLOWED_CNAES = [
  "5611201", // Restaurantes e similares
  "5611202", // Bares e outros estabelecimentos especializados em servir bebidas
  "5611203", // Lanchonetes, casas de chá, de sucos e similares
  "5611204", // Bares e outros estabelecimentos especializados em servir bebidas, sem entretenimento
  "5611205", // Bares e outros estabelecimentos especializados em servir bebidas, com entretenimento
  "5612100", // Serviços ambulantes de alimentação
  "5620101", // Fornecimento de alimentos preparados preponderantemente para empresas
  "5620102", // Serviços de alimentação para eventos e recepções - bufê
  "5620103", // Cantinas - serviços de alimentação privativos
  "5620104", // Fornecimento de alimentos preparados preponderantemente para consumo domiciliar
];

export function formatCNPJ(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function cleanCNPJ(cnpj: string): string {
  return cnpj.replace(/\D/g, "");
}

export function isValidCNPJ(cnpj: string): boolean {
  const digits = cleanCNPJ(cnpj);
  if (digits.length !== 14) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  // Validate check digits
  const calc = (str: string, weights: number[]) =>
    str.split("").reduce((sum, d, i) => sum + parseInt(d) * weights[i], 0);

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calc(digits.slice(0, 12), w1) % 11;
  const check1 = d1 < 2 ? 0 : 11 - d1;
  if (parseInt(digits[12]) !== check1) return false;

  const d2 = calc(digits.slice(0, 13), w2) % 11;
  const check2 = d2 < 2 ? 0 : 11 - d2;
  if (parseInt(digits[13]) !== check2) return false;

  return true;
}

export interface CNAEInfo {
  codigo: string;
  descricao: string;
}

export interface CNPJLookupResult {
  razao_social: string;
  nome_fantasia: string;
  cnae_fiscal: number;
  cnae_fiscal_descricao: string;
  cnaes_secundarios: { codigo: number; descricao: string }[];
  descricao_tipo_de_logradouro?: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  municipio: string;
  uf: string;
  cep: string;
  ddd_telefone_1: string;
  situacao_cadastral: number;
}

export async function lookupCNPJ(cnpj: string): Promise<CNPJLookupResult> {
  const digits = cleanCNPJ(cnpj);
  const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
  if (!response.ok) {
    throw new Error("CNPJ não encontrado na base da Receita Federal");
  }
  return response.json();
}

export function validateCNAE(data: CNPJLookupResult): {
  valid: boolean;
  matchedCNAEs: CNAEInfo[];
} {
  const allCnaes = [
    { codigo: String(data.cnae_fiscal), descricao: data.cnae_fiscal_descricao },
    ...data.cnaes_secundarios.map((c) => ({
      codigo: String(c.codigo),
      descricao: c.descricao,
    })),
  ];

  const matchedCNAEs = allCnaes.filter((cnae) =>
    ALLOWED_CNAES.some((allowed) => cnae.codigo.startsWith(allowed.slice(0, 4)))
  );

  return {
    valid: matchedCNAEs.length > 0,
    matchedCNAEs,
  };
}
