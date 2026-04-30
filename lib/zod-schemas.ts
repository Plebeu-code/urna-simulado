import { z } from "zod";
import { isValidCpf, sanitizeCpf } from "./cpf";
import { sanitizeCep } from "./cep";

export const ufSchema = z
  .string()
  .length(2, "UF deve ter 2 letras")
  .regex(/^[A-Z]{2}$/, "UF deve ser em maiúsculas");

export const cepSchema = z
  .string()
  .transform(sanitizeCep)
  .refine((v) => v.length === 8, "CEP deve ter 8 dígitos");

export const cadastroSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres").max(120),
  email: z.string().email("E-mail inválido").max(160).toLowerCase(),
  cpf: z
    .string()
    .transform(sanitizeCpf)
    .refine((v) => v.length === 11, "CPF deve ter 11 dígitos")
    .refine(isValidCpf, "CPF inválido"),
  password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres").max(72),
  cep: cepSchema,
  uf: ufSchema,
  cidade: z.string().min(2).max(80),
  bairro: z.string().max(80).optional().nullable(),
  logradouro: z.string().max(160).optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export const verificarSchema = z.object({
  email: z.string().email().toLowerCase(),
  code: z.string().regex(/^\d{6}$/, "Código deve ter 6 dígitos"),
});

export const reenviarCodigoSchema = z.object({
  email: z.string().email().toLowerCase(),
});

export const criarEleicaoSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(1000).optional(),
  cargo: z.string().min(2).max(80),
  uf: ufSchema.optional().nullable(),
  cidade: z.string().min(2).max(80).optional().nullable(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  allowBlank: z.boolean().default(true),
  numberLen: z.number().int().min(1).max(6).default(2),
});

export const atualizarStatusEleicaoSchema = z.object({
  status: z.enum(["DRAFT", "OPEN", "CLOSED"]),
});

const photoUrlSchema = z
  .string()
  .min(1, "Foto é obrigatória")
  .refine(
    (v) => v.startsWith("/uploads/") || /^https?:\/\//.test(v),
    "URL de foto inválida",
  );

export const candidatoPessoaSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres").max(120),
  email: z.string().email("E-mail inválido").max(160).toLowerCase(),
  cpf: z
    .string()
    .transform(sanitizeCpf)
    .refine((v) => v.length === 11, "CPF deve ter 11 dígitos")
    .refine(isValidCpf, "CPF inválido"),
  cep: cepSchema,
  uf: ufSchema,
  cidade: z.string().min(2).max(80),
  bairro: z.string().max(80).optional().nullable(),
  logradouro: z.string().max(160).optional().nullable(),
  photoUrl: photoUrlSchema,
  bio: z.string().max(500).optional().nullable(),
});

export const atualizarCandidatoPessoaSchema = candidatoPessoaSchema.partial();

export const vincularCandidatoSchema = z.object({
  userId: z.string().min(1),
  number: z.number().int().positive(),
  ballotName: z.string().min(2).max(80),
  party: z.string().max(60).optional().nullable(),
});

export const votarSchema = z
  .object({
    digitos: z.string().regex(/^\d+$/).optional(),
    branco: z.boolean().optional(),
  })
  .refine((d) => d.branco === true || !!d.digitos, {
    message: "Informe dígitos ou branco=true",
  });

export type CadastroInput = z.infer<typeof cadastroSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerificarInput = z.infer<typeof verificarSchema>;
export type CriarEleicaoInput = z.infer<typeof criarEleicaoSchema>;
export type CandidatoPessoaInput = z.infer<typeof candidatoPessoaSchema>;
export type VincularCandidatoInput = z.infer<typeof vincularCandidatoSchema>;
export type VotarInput = z.infer<typeof votarSchema>;
