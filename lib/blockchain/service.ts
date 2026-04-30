import { ethers } from "ethers";
import abi from "./VotingSystem.abi.json";
import deployment from "./deployment.json";

// ─── Tipos ─────────────────────────────────────────────────────────────────────

export interface ElectionOnChain {
  title: string;
  cargo: string;
  isOpen: boolean;
  createdAt: Date;
  totalVotes: number;
}

export interface VoteResult {
  txHash: string;
  blockNumber: number;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

/** Converte um ID de string (do banco) em bytes32 para o contrato. */
export function toBytes32(id: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(id));
}

/** Hash do CPF do eleitor — preserva privacidade on-chain. */
export function toVoterHash(cpf: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(cpf));
}

export const BLANK_ID = toBytes32("BLANK");
export const NULL_ID = toBytes32("NULL");

// ─── Provider / Signer ─────────────────────────────────────────────────────────

function getProvider(): ethers.JsonRpcProvider {
  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || "http://127.0.0.1:8545";
  return new ethers.JsonRpcProvider(rpcUrl);
}

function getSigner(): ethers.Wallet {
  const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("BLOCKCHAIN_PRIVATE_KEY não configurada no .env");
  }
  return new ethers.Wallet(privateKey, getProvider());
}

function getContract(signer?: ethers.Wallet) {
  const address = deployment.address;
  if (!address) {
    throw new Error(
      "Contrato não deployado. Execute: cd blockchain && npm run deploy:local"
    );
  }
  const runner = signer ?? getProvider();
  return new ethers.Contract(address, abi, runner);
}

// ─── Funções de escrita (onlyOwner — chamadas pelo servidor) ───────────────────

/**
 * Registra uma nova eleição na blockchain.
 * Deve ser chamado quando uma eleição é criada no admin.
 */
export async function createElectionOnChain(
  electionId: string,
  title: string,
  cargo: string
): Promise<VoteResult> {
  const signer = getSigner();
  const contract = getContract(signer);

  const tx = await contract.createElection(toBytes32(electionId), title, cargo);
  const receipt = await tx.wait();

  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Abre a eleição para votos na blockchain.
 */
export async function openElectionOnChain(electionId: string): Promise<VoteResult> {
  const signer = getSigner();
  const contract = getContract(signer);

  const tx = await contract.openElection(toBytes32(electionId));
  const receipt = await tx.wait();

  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Encerra a eleição na blockchain.
 */
export async function closeElectionOnChain(electionId: string): Promise<VoteResult> {
  const signer = getSigner();
  const contract = getContract(signer);

  const tx = await contract.closeElection(toBytes32(electionId));
  const receipt = await tx.wait();

  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Registra um voto na blockchain.
 *
 * @param electionId       ID da eleição (do banco de dados)
 * @param voterHashOrCpf   Hash do eleitor já calculado (do banco), ou CPF bruto
 * @param candidateId      ID do candidato (do banco), "BLANK" ou "NULL"
 *
 * O voterHash do banco (sha256 de userId|electionId|secret) é passado diretamente
 * para manter consistência entre banco e blockchain sem expor dados pessoais.
 */
export async function castVoteOnChain(
  electionId: string,
  voterHashOrCpf: string,
  candidateId: string
): Promise<VoteResult> {
  const signer = getSigner();
  const contract = getContract(signer);

  const electionIdBytes = toBytes32(electionId);
  // Converte o voterHash (string hex ou CPF) em bytes32
  const voterHashBytes = ethers.keccak256(ethers.toUtf8Bytes(voterHashOrCpf));
  const candidateIdBytes = toBytes32(candidateId);

  const tx = await contract.castVote(electionIdBytes, voterHashBytes, candidateIdBytes);
  const receipt = await tx.wait();

  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

// ─── Funções de leitura (públicas) ─────────────────────────────────────────────

/**
 * Retorna dados públicos de uma eleição registrada on-chain.
 */
export async function getElectionOnChain(
  electionId: string
): Promise<ElectionOnChain | null> {
  try {
    const contract = getContract();
    const [title, cargo, isOpen, createdAt, total] =
      await contract.getElection(toBytes32(electionId));

    return {
      title,
      cargo,
      isOpen,
      createdAt: new Date(Number(createdAt) * 1000),
      totalVotes: Number(total),
    };
  } catch {
    return null;
  }
}

/**
 * Retorna quantos votos um candidato recebeu on-chain.
 */
export async function getVoteCountOnChain(
  electionId: string,
  candidateId: string
): Promise<number> {
  const contract = getContract();
  const count = await contract.getVoteCount(
    toBytes32(electionId),
    toBytes32(candidateId)
  );
  return Number(count);
}

/**
 * Retorna o total de votos de uma eleição on-chain.
 */
export async function getTotalVotesOnChain(electionId: string): Promise<number> {
  const contract = getContract();
  return Number(await contract.getTotalVotes(toBytes32(electionId)));
}

/**
 * Verifica se um eleitor (por CPF) já votou em uma eleição on-chain.
 */
export async function checkHasVotedOnChain(
  electionId: string,
  voterCpf: string
): Promise<boolean> {
  const contract = getContract();
  return await contract.checkHasVoted(
    toBytes32(electionId),
    toVoterHash(voterCpf)
  );
}

/**
 * Retorna resultados completos de uma eleição on-chain,
 * dado um mapa de candidatos { id => label }.
 */
export async function getElectionResultsOnChain(
  electionId: string,
  candidates: { id: string; label: string }[]
): Promise<{ label: string; votes: number; percentage: number }[]> {
  const total = await getTotalVotesOnChain(electionId);

  const results = await Promise.all(
    candidates.map(async (c) => {
      const votes = await getVoteCountOnChain(electionId, c.id);
      return {
        label: c.label,
        votes,
        percentage: total > 0 ? Math.round((votes / total) * 100 * 10) / 10 : 0,
      };
    })
  );

  return results.sort((a, b) => b.votes - a.votes);
}
