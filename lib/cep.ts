export type ViaCepAddress = {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export function sanitizeCep(v: string): string {
  return v.replace(/\D/g, "").slice(0, 8);
}

export function formatCep(v: string): string {
  const d = sanitizeCep(v);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}

export function isValidCepFormat(v: string): boolean {
  return sanitizeCep(v).length === 8;
}

export async function fetchViaCep(cep: string, signal?: AbortSignal): Promise<ViaCepAddress | null> {
  const d = sanitizeCep(cep);
  if (d.length !== 8) return null;
  const res = await fetch(`https://viacep.com.br/ws/${d}/json/`, { signal });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    cep?: string;
    logradouro?: string;
    bairro?: string;
    localidade?: string;
    uf?: string;
    erro?: boolean;
  };
  if (data.erro || !data.uf || !data.localidade) return null;
  return {
    cep: data.cep ?? d,
    logradouro: data.logradouro ?? "",
    bairro: data.bairro ?? "",
    cidade: data.localidade,
    uf: data.uf,
  };
}
