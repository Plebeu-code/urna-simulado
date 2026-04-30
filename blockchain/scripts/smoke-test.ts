/**
 * Smoke test rápido — simula o fluxo completo:
 * criar eleição → abrir → votar → consultar resultados
 */
import { ethers } from "hardhat";

async function main() {
  const [owner] = await ethers.getSigners();

  // Conecta ao contrato já deployado
  const address = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const Factory = await ethers.getContractFactory("VotingSystem");
  const contract = Factory.attach(address);

  console.log("🔗 Conectado ao contrato:", address);
  console.log("👤 Conta:", owner.address);
  console.log("");

  // Helpers
  const id = (s: string) => ethers.keccak256(ethers.toUtf8Bytes(s));

  const ELECTION_ID = id("eleicao-prefeito-2026");
  const CAND_JOAO   = id("candidato-joao-silva");
  const CAND_MARIA  = id("candidato-maria-santos");
  const VOTER_1     = id("hash-eleitor-001");
  const VOTER_2     = id("hash-eleitor-002");
  const VOTER_3     = id("hash-eleitor-003");
  const BLANK       = id("BLANK");
  const NULL_VOTE   = id("NULL");

  // 1. Criar eleição
  console.log("📋 1. Criando eleição...");
  let tx = await (contract as any).createElection(ELECTION_ID, "Eleição Prefeito 2026", "Prefeito");
  await tx.wait();
  console.log("   ✅ Eleição criada. Tx:", tx.hash);

  // 2. Abrir eleição
  console.log("🔓 2. Abrindo eleição...");
  tx = await (contract as any).openElection(ELECTION_ID);
  await tx.wait();
  console.log("   ✅ Eleição aberta.");

  // 3. Registrar votos
  console.log("🗳️  3. Registrando votos...");
  tx = await (contract as any).castVote(ELECTION_ID, VOTER_1, CAND_JOAO);
  await tx.wait();
  console.log("   ✅ Eleitor 1 → João Silva");

  tx = await (contract as any).castVote(ELECTION_ID, VOTER_2, CAND_MARIA);
  await tx.wait();
  console.log("   ✅ Eleitor 2 → Maria Santos");

  tx = await (contract as any).castVote(ELECTION_ID, VOTER_3, BLANK);
  await tx.wait();
  console.log("   ✅ Eleitor 3 → Branco");

  // 4. Testar voto duplo (deve falhar)
  console.log("🚫 4. Testando voto duplo (deve rejeitar)...");
  try {
    await (contract as any).castVote(ELECTION_ID, VOTER_1, CAND_MARIA);
    console.log("   ❌ ERRO: deveria ter rejeitado!");
  } catch {
    console.log("   ✅ Corretamente rejeitado — voto duplo impossível");
  }

  // 5. Fechar eleição
  console.log("🔒 5. Fechando eleição...");
  tx = await (contract as any).closeElection(ELECTION_ID);
  await tx.wait();
  console.log("   ✅ Eleição encerrada.");

  // 6. Testar voto após encerramento (deve falhar)
  console.log("🚫 6. Testando voto após encerramento (deve rejeitar)...");
  try {
    const VOTER_4 = id("hash-eleitor-004");
    await (contract as any).castVote(ELECTION_ID, VOTER_4, CAND_JOAO);
    console.log("   ❌ ERRO: deveria ter rejeitado!");
  } catch {
    console.log("   ✅ Corretamente rejeitado — eleição fechada");
  }

  // 7. Consultar resultados
  console.log("\n📊 7. Resultados on-chain:");
  const total  = await (contract as any).getTotalVotes(ELECTION_ID);
  const joao   = await (contract as any).getVoteCount(ELECTION_ID, CAND_JOAO);
  const maria  = await (contract as any).getVoteCount(ELECTION_ID, CAND_MARIA);
  const branco = await (contract as any).getVoteCount(ELECTION_ID, BLANK);
  const nulo   = await (contract as any).getVoteCount(ELECTION_ID, NULL_VOTE);

  const pct = (v: bigint) => total > 0n ? ((Number(v) / Number(total)) * 100).toFixed(1) + "%" : "0%";

  console.log(`   Total de votos : ${total}`);
  console.log(`   João Silva     : ${joao}  (${pct(joao)})`);
  console.log(`   Maria Santos   : ${maria}  (${pct(maria)})`);
  console.log(`   Branco         : ${branco}  (${pct(branco)})`);
  console.log(`   Nulo           : ${nulo}  (${pct(nulo)})`);

  // 8. Dados da eleição
  const [title, cargo, isOpen, createdAt] = await (contract as any).getElection(ELECTION_ID);
  console.log("\n📋 8. Dados da eleição:");
  console.log(`   Título    : ${title}`);
  console.log(`   Cargo     : ${cargo}`);
  console.log(`   Status    : ${isOpen ? "Aberta" : "Encerrada"}`);
  console.log(`   Criada em : ${new Date(Number(createdAt) * 1000).toLocaleString("pt-BR")}`);

  console.log("\n🎉 Smoke test concluído com sucesso!");
}

main().catch((err) => {
  console.error("❌ Erro:", err.message);
  process.exitCode = 1;
});
