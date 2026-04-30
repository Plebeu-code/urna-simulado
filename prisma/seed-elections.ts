import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Admin para ser o criador das eleições
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) throw new Error("Rode prisma/seed.ts primeiro para criar o admin.");

  // ── Candidatos (usuários com role CANDIDATE) ──────────────────────────────
  const candidates = await Promise.all([
    prisma.user.upsert({
      where: { cpf: "11111111111" },
      update: {},
      create: {
        name: "Ana Paula Ferreira",
        cpf: "11111111111",
        email: "ana.ferreira@partido.br",
        role: "CANDIDATE",
        uf: "SP",
        cidade: "São Paulo",
        emailVerified: new Date(),
      },
    }),
    prisma.user.upsert({
      where: { cpf: "22222222222" },
      update: {},
      create: {
        name: "Carlos Menezes",
        cpf: "22222222222",
        email: "carlos.menezes@partido.br",
        role: "CANDIDATE",
        uf: "SP",
        cidade: "São Paulo",
        emailVerified: new Date(),
      },
    }),
    prisma.user.upsert({
      where: { cpf: "33333333333" },
      update: {},
      create: {
        name: "Beatriz Souza",
        cpf: "33333333333",
        email: "beatriz.souza@partido.br",
        role: "CANDIDATE",
        uf: "SP",
        cidade: "São Paulo",
        emailVerified: new Date(),
      },
    }),
    prisma.user.upsert({
      where: { cpf: "44444444444" },
      update: {},
      create: {
        name: "Roberto Lima",
        cpf: "44444444444",
        email: "roberto.lima@partido.br",
        role: "CANDIDATE",
        uf: "RJ",
        cidade: "Rio de Janeiro",
        emailVerified: new Date(),
      },
    }),
    prisma.user.upsert({
      where: { cpf: "55555555555" },
      update: {},
      create: {
        name: "Fernanda Costa",
        cpf: "55555555555",
        email: "fernanda.costa@partido.br",
        role: "CANDIDATE",
        uf: "RJ",
        cidade: "Rio de Janeiro",
        emailVerified: new Date(),
      },
    }),
    prisma.user.upsert({
      where: { cpf: "66666666666" },
      update: {},
      create: {
        name: "Marcos Oliveira",
        cpf: "66666666666",
        email: "marcos.oliveira@partido.br",
        role: "CANDIDATE",
        uf: "MG",
        cidade: "Belo Horizonte",
        emailVerified: new Date(),
      },
    }),
    prisma.user.upsert({
      where: { cpf: "77777777777" },
      update: {},
      create: {
        name: "Julia Martins",
        cpf: "77777777777",
        email: "julia.martins@partido.br",
        role: "CANDIDATE",
        uf: "MG",
        cidade: "Belo Horizonte",
        emailVerified: new Date(),
      },
    }),
  ]);

  const [ana, carlos, beatriz, roberto, fernanda, marcos, julia] = candidates;

  // ── Eleição 1: Presidente (nacional, aberta) ──────────────────────────────
  const eleicaoPresidente = await prisma.election.upsert({
    where: { id: "eleicao-presidente-2026" },
    update: { status: "OPEN" },
    create: {
      id: "eleicao-presidente-2026",
      title: "Eleição Presidencial 2026",
      description: "Eleição para Presidente da República do Brasil.",
      cargo: "Presidente",
      status: "OPEN",
      allowBlank: true,
      numberLen: 2,
      startsAt: new Date("2026-01-01"),
      endsAt: new Date("2026-12-31"),
      createdById: admin.id,
    },
  });

  await upsertCandidate(eleicaoPresidente.id, ana.id,    13, "Ana Ferreira",   "PDT");
  await upsertCandidate(eleicaoPresidente.id, carlos.id, 22, "Carlos Menezes", "PL");
  await upsertCandidate(eleicaoPresidente.id, beatriz.id,45, "Beatriz Souza",  "PT");

  console.log("✓ Eleição Presidencial 2026 (OPEN) — 3 candidatos");

  // ── Eleição 2: Governador SP (aberta) ─────────────────────────────────────
  const eleicaoGovSP = await prisma.election.upsert({
    where: { id: "eleicao-governador-sp-2026" },
    update: { status: "OPEN" },
    create: {
      id: "eleicao-governador-sp-2026",
      title: "Governador do Estado de São Paulo 2026",
      description: "Eleição para Governador do Estado de São Paulo.",
      cargo: "Governador",
      uf: "SP",
      cidade: null,
      status: "OPEN",
      allowBlank: true,
      numberLen: 2,
      startsAt: new Date("2026-01-01"),
      endsAt: new Date("2026-12-31"),
      createdById: admin.id,
    },
  });

  await upsertCandidate(eleicaoGovSP.id, ana.id,    15, "Ana Ferreira",   "PDT");
  await upsertCandidate(eleicaoGovSP.id, marcos.id, 33, "Marcos Oliveira","MDB");

  console.log("✓ Governador SP 2026 (OPEN) — 2 candidatos");

  // ── Eleição 3: Prefeito Rio de Janeiro (aberta) ───────────────────────────
  const eleicaoPrefRJ = await prisma.election.upsert({
    where: { id: "eleicao-prefeito-rj-2026" },
    update: { status: "OPEN" },
    create: {
      id: "eleicao-prefeito-rj-2026",
      title: "Prefeito do Rio de Janeiro 2026",
      description: "Eleição para Prefeito da cidade do Rio de Janeiro.",
      cargo: "Prefeito",
      uf: "RJ",
      cidade: "Rio de Janeiro",
      status: "OPEN",
      allowBlank: true,
      numberLen: 2,
      startsAt: new Date("2026-01-01"),
      endsAt: new Date("2026-12-31"),
      createdById: admin.id,
    },
  });

  await upsertCandidate(eleicaoPrefRJ.id, roberto.id,  10, "Roberto Lima",   "PSDB");
  await upsertCandidate(eleicaoPrefRJ.id, fernanda.id, 20, "Fernanda Costa", "PP");
  await upsertCandidate(eleicaoPrefRJ.id, julia.id,    55, "Julia Martins",  "PSD");

  console.log("✓ Prefeito Rio de Janeiro 2026 (OPEN) — 3 candidatos");

  // ── Eleição 4: Vereador BH (rascunho, para testar status DRAFT) ───────────
  const eleicaoVereadorBH = await prisma.election.upsert({
    where: { id: "eleicao-vereador-bh-2026" },
    update: {},
    create: {
      id: "eleicao-vereador-bh-2026",
      title: "Vereador de Belo Horizonte 2026",
      description: "Eleição para Vereador da cidade de Belo Horizonte.",
      cargo: "Vereador",
      uf: "MG",
      cidade: "Belo Horizonte",
      status: "DRAFT",
      allowBlank: true,
      numberLen: 5,
      startsAt: new Date("2026-06-01"),
      endsAt: new Date("2026-06-30"),
      createdById: admin.id,
    },
  });

  await upsertCandidate(eleicaoVereadorBH.id, marcos.id, 10010, "Marcos Oliveira", "MDB");
  await upsertCandidate(eleicaoVereadorBH.id, julia.id,  20020, "Julia Martins",   "PSD");

  console.log("✓ Vereador BH 2026 (DRAFT) — 2 candidatos");

  console.log("\nPronto! Eleições criadas:");
  console.log("  • Eleição Presidencial 2026    [OPEN]");
  console.log("  • Governador SP 2026           [OPEN]");
  console.log("  • Prefeito Rio de Janeiro 2026 [OPEN]");
  console.log("  • Vereador BH 2026             [DRAFT]");
}

async function upsertCandidate(
  electionId: string,
  userId: string,
  number: number,
  ballotName: string,
  party: string
) {
  return prisma.candidate.upsert({
    where: { electionId_userId: { electionId, userId } },
    update: {},
    create: { electionId, userId, number, ballotName, party },
  });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
