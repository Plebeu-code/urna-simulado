/**
 * Sincroniza eleições já existentes no banco com o smart contract.
 * Use quando eleições foram criadas antes da integração blockchain,
 * ou após redesploy do contrato.
 *
 * Usage: npx tsx prisma/sync-blockchain.ts
 */
import { PrismaClient } from "@prisma/client";
import { createElectionOnChain, openElectionOnChain, closeElectionOnChain } from "../lib/blockchain/service";

const prisma = new PrismaClient();

async function main() {
  const elections = await prisma.election.findMany({ orderBy: { createdAt: "asc" } });
  console.log(`Sincronizando ${elections.length} eleições...\n`);

  for (const e of elections) {
    try {
      // 1. Cria no contrato (ignora se já existir)
      let jaExistia = false;
      await createElectionOnChain(e.id, e.title, e.cargo).catch((err: Error) => {
        if (err.message?.includes("ja existe") || err.message?.includes("already")) {
          jaExistia = true;
          return;
        }
        throw err;
      });
      console.log(`  ${jaExistia ? "~" : "✓"} ${jaExistia ? "Já existia" : "Criada"} on-chain: "${e.title}"`);

      // 2. Aplica o status atual (ignora se já estiver no estado correto)
      if (e.status === "OPEN") {
        let jaAberta = false;
        await openElectionOnChain(e.id).catch((err: Error) => {
          if (err.message?.includes("ja esta aberta")) { jaAberta = true; return; }
          throw err;
        });
        console.log(`  ${jaAberta ? "~" : "✓"} ${jaAberta ? "Já estava aberta" : "Aberta"} on-chain: "${e.title}"`);
      } else if (e.status === "CLOSED") {
        await openElectionOnChain(e.id).catch(() => null);
        let jaFechada = false;
        await closeElectionOnChain(e.id).catch((err: Error) => {
          if (err.message?.includes("ja esta fechada")) { jaFechada = true; return; }
          throw err;
        });
        console.log(`  ${jaFechada ? "~" : "✓"} ${jaFechada ? "Já estava fechada" : "Fechada"} on-chain: "${e.title}"`);
      }
    } catch (err: unknown) {
      console.error(`  ✗ Erro em "${e.title}":`, (err as Error).message);
    }
  }

  console.log("\nSincronização concluída.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
