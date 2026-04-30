import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Fazendo deploy com a conta:", deployer.address);
  console.log(
    "Saldo:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    "ETH"
  );

  const Factory = await ethers.getContractFactory("VotingSystem");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const network = await ethers.provider.getNetwork();

  console.log("\n✅ VotingSystem deployado!");
  console.log("   Endereço:  ", address);
  console.log("   Rede:      ", network.name, `(chainId: ${network.chainId})`);
  console.log("   Tx hash:   ", contract.deploymentTransaction()?.hash);

  // Salva o endereço e ABI na pasta do Next.js para integração
  const outDir = path.resolve(__dirname, "../../lib/blockchain");
  fs.mkdirSync(outDir, { recursive: true });

  const deployInfo = {
    address,
    network: network.name,
    chainId: Number(network.chainId),
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(outDir, "deployment.json"),
    JSON.stringify(deployInfo, null, 2)
  );

  // Copia o ABI gerado pelo Hardhat
  const artifactPath = path.resolve(
    __dirname,
    "../artifacts/contracts/VotingSystem.sol/VotingSystem.json"
  );
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(
      path.join(outDir, "VotingSystem.abi.json"),
      JSON.stringify(artifact.abi, null, 2)
    );
    console.log("\n📁 Arquivos salvos em lib/blockchain/");
  }

  if (network.name !== "hardhat" && network.name !== "localhost") {
    console.log("\n🔍 Para verificar no Etherscan:");
    console.log(`   npx hardhat verify --network ${network.name} ${address}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
