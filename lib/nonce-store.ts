import { randomBytes } from "crypto";

interface NonceEntry {
  nonce: string;
  expires: number;
}

// Persiste no globalThis para sobreviver ao hot-reload do Next.js em dev.
// Em produção, substitua por Redis ou tabela no banco.
const g = globalThis as typeof globalThis & { __nonceStore?: Map<string, NonceEntry> };
if (!g.__nonceStore) g.__nonceStore = new Map();
const store = g.__nonceStore;

export function generateNonce(address: string): string {
  const nonce = randomBytes(16).toString("hex");
  store.set(address.toLowerCase(), {
    nonce,
    expires: Date.now() + 5 * 60 * 1000,
  });
  return nonce;
}

export function consumeNonce(address: string): string | null {
  const key = address.toLowerCase();
  const entry = store.get(key);
  if (!entry || Date.now() > entry.expires) {
    store.delete(key);
    return null;
  }
  store.delete(key);
  return entry.nonce;
}
