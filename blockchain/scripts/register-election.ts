/**
 * Registra uma eleição existente no banco de dados na blockchain.
 * Uso: npx hardhat run scripts/register-election.ts --network localhost
 *
 * Edite as variáveis abaixo antes de rodar.
 */
import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

// ── Configure aqui ─────────────────────────────────────────────────────
const ELECTION_ID    = "cmo3ugibn0002rc03hy6pxqfv";  // ID do banco
const ELECTION_TITLE = "Presidente da Turma 2026";
const ELECTION_CARGO = "Presidente";
// ───────────────────────────────────────────────────────────────────────

async function main() {
  const deploymentPath = path.resolve(__dirname, "../../lib/blockchain/deployment.json");
  const { address } = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));

  const [owner] = await ethers.getSigners();
  const Factory = await ethers.getContractFactory("VotingSystem");
  const contract = Factory.attach(address);

  const idBytes32 = ethers.keccak256(ethers.toUtf8Bytes(ELECTION_ID));

  console.log("🔗 Contrato:", address);
  console.log("📋 Eleição :", ELECTION_ID);
  console.log("   bytes32 :", idBytes32);
  console.log("");

  // Cria a eleição on-chain
  console.log("1. Criando eleição on-chain...");
  let tx = await (contract as any).createElection(idBytes32, ELECTION_TITLE, ELECTION_CARGO);
  let receipt = await tx.wait();
  console.log("   ✅ Tx:", receipt.hash);

  // Abre para votos
  console.log("2. Abrindo para votos...");
  tx = await (contract as any).openElection(idBytes32);
  receipt = await tx.wait();
  console.log("   ✅ Tx:", receipt.hash);

  console.log("\n✅ Eleição registrada e aberta na blockchain!");
  console.log("   Agora teste em: http://localhost:3000/verificar/" + ELECTION_ID);
}

main().catch((err) => {
  console.error("❌", err.message);
  process.exitCode = 1;
});
