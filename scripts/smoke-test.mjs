// Smoke test: admin login → cria eleição → candidato → abre → eleitor → verifica → vota → comprovante
// Usa fetch nativo do Node 18+. Lê o código de verificação direto do arquivo de log (em dev).

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const prisma = new PrismaClient();

function cookieJar() {
  const jar = new Map();
  return {
    extract(res) {
      const raw = res.headers.getSetCookie?.() ?? [];
      for (const c of raw) {
        const [pair] = c.split(";");
        const [k, ...rest] = pair.split("=");
        jar.set(k.trim(), rest.join("=").trim());
      }
    },
    header() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
  };
}

async function req(jar, path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: {
      "content-type": "application/json",
      "x-requested-with": "fetch",
      cookie: jar.header(),
      ...(opts.headers ?? {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  jar.extract(res);
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

function assert(cond, msg) {
  if (!cond) { console.error("✗", msg); process.exit(1); }
  console.log("✓", msg);
}

async function main() {
  // Cleanup
  await prisma.vote.deleteMany({});
  await prisma.candidate.deleteMany({});
  await prisma.election.deleteMany({});
  await prisma.verificationCode.deleteMany({});
  await prisma.user.deleteMany({ where: { role: { not: "ADMIN" } } });

  const admin = cookieJar();
  let r;

  r = await req(admin, "/api/auth/login", {
    method: "POST",
    body: { email: "admin@urna.local", password: "admin123" },
  });
  assert(r.status === 200, "admin login OK");

  r = await req(admin, "/api/eleicoes", {
    method: "POST",
    body: {
      title: "Presidente da Turma 2026",
      cargo: "Presidente",
      uf: "SP",
      cidade: "São Paulo",
      startsAt: new Date(Date.now() - 60_000).toISOString(),
      endsAt: new Date(Date.now() + 60 * 60_000).toISOString(),
      allowBlank: true,
      numberLen: 2,
    },
  });
  assert(r.status === 200 && r.json.election?.id, "criar eleição OK");
  const electionId = r.json.election.id;

  // 1) Cadastra pessoas candidatas (área nova /admin/candidatos)
  r = await req(admin, "/api/candidatos", {
    method: "POST",
    body: {
      name: "João Silva",
      email: "joao.silva@urna.local",
      cpf: "52998224725",
      cep: "01310100",
      uf: "SP",
      cidade: "São Paulo",
      photoUrl: "/uploads/candidatos/placeholder-10.jpg",
    },
  });
  assert(r.status === 200 && r.json.candidate?.id, "cadastrar pessoa candidata João OK");
  const joaoId = r.json.candidate.id;

  r = await req(admin, "/api/candidatos", {
    method: "POST",
    body: {
      name: "Maria Souza",
      email: "maria.souza@urna.local",
      cpf: "15350946056",
      cep: "01310100",
      uf: "SP",
      cidade: "São Paulo",
      photoUrl: "/uploads/candidatos/placeholder-20.jpg",
    },
  });
  assert(r.status === 200 && r.json.candidate?.id, "cadastrar pessoa candidata Maria OK");
  const mariaId = r.json.candidate.id;

  // 2) Vincula candidaturas à eleição
  r = await req(admin, `/api/eleicoes/${electionId}/candidatos`, {
    method: "POST",
    body: {
      userId: joaoId,
      number: 10,
      ballotName: "João Silva",
      party: "Chapa Azul",
    },
  });
  assert(r.status === 200, "vincular candidato 10 OK");

  r = await req(admin, `/api/eleicoes/${electionId}/candidatos`, {
    method: "POST",
    body: {
      userId: mariaId,
      number: 20,
      ballotName: "Maria Souza",
      party: "Chapa Verde",
    },
  });
  assert(r.status === 200, "vincular candidato 20 OK");

  r = await req(admin, `/api/eleicoes/${electionId}`, {
    method: "PATCH",
    body: { status: "OPEN" },
  });
  assert(r.status === 200 && r.json.election.status === "OPEN", "abrir eleição OK");

  // Voter registration
  const voter = cookieJar();
  r = await req(voter, "/api/auth/cadastro", {
    method: "POST",
    body: {
      name: "Ana Paula",
      email: "ana@urna.local",
      cpf: "11144477735",
      password: "senha12345",
      cep: "01310100",
      uf: "SP",
      cidade: "São Paulo",
    },
  });
  assert(r.status === 200, "cadastro eleitor OK");

  // Buscar usuário + gerar novo código em claro (só para teste — em prod o código
  // chega pelo e-mail). Substituímos o código existente por um fresh.
  const user = await prisma.user.findUnique({ where: { email: "ana@urna.local" } });
  const testCode = "123456";
  const codeHash = await bcrypt.hash(testCode, 10);
  await prisma.verificationCode.deleteMany({ where: { userId: user.id } });
  await prisma.verificationCode.create({
    data: {
      userId: user.id,
      codeHash,
      type: "EMAIL_VERIFY",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  r = await req(voter, "/api/auth/verificar", {
    method: "POST",
    body: { email: "ana@urna.local", code: testCode },
  });
  assert(r.status === 200 && r.json.ok, "verificar código OK → login automático");

  // Vota
  r = await req(voter, `/api/eleicoes/${electionId}/votar`, {
    method: "POST",
    body: { digitos: "10" },
  });
  assert(r.status === 200 && r.json.voteId, "voto em candidato 10 OK");
  const voteId = r.json.voteId;

  // Voto duplo bloqueado
  r = await req(voter, `/api/eleicoes/${electionId}/votar`, {
    method: "POST",
    body: { digitos: "20" },
  });
  assert(r.status === 403 || r.status === 409, "voto duplo bloqueado");

  // Eleitor fora da cidade: cria, verifica e confirma que NÃO vê a eleição
  const otherVoter = cookieJar();
  r = await req(otherVoter, "/api/auth/cadastro", {
    method: "POST",
    body: {
      name: "Carlos Rio",
      email: "carlos@urna.local",
      cpf: "12345678909",
      password: "senha12345",
      cep: "20040002",
      uf: "RJ",
      cidade: "Rio de Janeiro",
    },
  });
  assert(r.status === 200, "cadastro eleitor do RJ OK");

  const otherUser = await prisma.user.findUnique({ where: { email: "carlos@urna.local" } });
  await prisma.verificationCode.deleteMany({ where: { userId: otherUser.id } });
  await prisma.verificationCode.create({
    data: {
      userId: otherUser.id,
      codeHash: await bcrypt.hash("654321", 10),
      type: "EMAIL_VERIFY",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });
  r = await req(otherVoter, "/api/auth/verificar", {
    method: "POST",
    body: { email: "carlos@urna.local", code: "654321" },
  });
  assert(r.status === 200, "verificar eleitor RJ OK");

  r = await req(otherVoter, `/api/eleicoes/${electionId}/votar`, {
    method: "POST",
    body: { digitos: "10" },
  });
  assert(r.status === 403, "eleitor do RJ bloqueado por localidade");

  // Voto em branco com outro eleitor de SP
  const blankVoter = cookieJar();
  r = await req(blankVoter, "/api/auth/cadastro", {
    method: "POST",
    body: {
      name: "Beatriz Teste",
      email: "bia@urna.local",
      cpf: "98765432100",
      password: "senha12345",
      cep: "01310100",
      uf: "SP",
      cidade: "São Paulo",
    },
  });
  assert(r.status === 200, "cadastro eleitor branco OK");
  const bUser = await prisma.user.findUnique({ where: { email: "bia@urna.local" } });
  await prisma.verificationCode.deleteMany({ where: { userId: bUser.id } });
  await prisma.verificationCode.create({
    data: {
      userId: bUser.id,
      codeHash: await bcrypt.hash("111111", 10),
      type: "EMAIL_VERIFY",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });
  await req(blankVoter, "/api/auth/verificar", { method: "POST", body: { email: "bia@urna.local", code: "111111" } });
  r = await req(blankVoter, `/api/eleicoes/${electionId}/votar`, {
    method: "POST",
    body: { branco: true },
  });
  assert(r.status === 200, "voto em branco OK");

  // Voto nulo: candidato inexistente
  const nullVoter = cookieJar();
  r = await req(nullVoter, "/api/auth/cadastro", {
    method: "POST",
    body: {
      name: "Daniel Teste",
      email: "daniel@urna.local",
      cpf: "22233344405",
      password: "senha12345",
      cep: "01310100",
      uf: "SP",
      cidade: "São Paulo",
    },
  });
  assert(r.status === 200, "cadastro eleitor nulo OK");
  const dUser = await prisma.user.findUnique({ where: { email: "daniel@urna.local" } });
  await prisma.verificationCode.deleteMany({ where: { userId: dUser.id } });
  await prisma.verificationCode.create({
    data: {
      userId: dUser.id,
      codeHash: await bcrypt.hash("222222", 10),
      type: "EMAIL_VERIFY",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });
  await req(nullVoter, "/api/auth/verificar", { method: "POST", body: { email: "daniel@urna.local", code: "222222" } });
  r = await req(nullVoter, `/api/eleicoes/${electionId}/votar`, {
    method: "POST",
    body: { digitos: "99" },
  });
  assert(r.status === 200, "voto nulo (99) aceito como isNull");

  // Fecha a eleição
  r = await req(admin, `/api/eleicoes/${electionId}`, {
    method: "PATCH",
    body: { status: "CLOSED" },
  });
  assert(r.status === 200 && r.json.election.status === "CLOSED", "fechar eleição OK");

  // Resultado
  r = await req(admin, `/api/eleicoes/${electionId}/resultado`, { method: "GET" });
  assert(r.status === 200, "resultado acessível admin");
  const candidato10 = r.json.candidates.find((c) => c.number === 10);
  const candidato20 = r.json.candidates.find((c) => c.number === 20);
  assert(candidato10?.votes === 1, `candidato 10 tem 1 voto (got ${candidato10?.votes})`);
  assert(candidato20?.votes === 0, `candidato 20 tem 0 votos (got ${candidato20?.votes})`);
  assert(r.json.blank === 1, `1 voto em branco (got ${r.json.blank})`);
  assert(r.json.null === 1, `1 voto nulo (got ${r.json.null})`);
  assert(r.json.totalVotes === 3, `total 3 votos (got ${r.json.totalVotes})`);
  assert(r.json.eligibleCount === 3, `3 eleitores elegíveis em SP (got ${r.json.eligibleCount})`);
  assert(r.json.abstention === 0, `0 abstenções (got ${r.json.abstention})`);

  console.log("\n✓✓✓ TODOS OS TESTES PASSARAM ✓✓✓");
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
