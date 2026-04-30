import { expect } from "chai";
import { ethers } from "hardhat";
import { VotingSystem } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

// Helpers para simular os IDs que o servidor vai gerar
function toElectionId(id: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(id));
}

function toCandidateId(id: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(id));
}

function toVoterHash(cpf: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(cpf));
}

const BLANK_ID = toCandidateId("BLANK");
const NULL_ID = toCandidateId("NULL");

describe("VotingSystem", () => {
  let contract: VotingSystem;
  let owner: HardhatEthersSigner;
  let other: HardhatEthersSigner;

  // IDs de eleição e candidatos para os testes
  const electionId = toElectionId("eleicao-2024-prefeito");
  const candidateA = toCandidateId("candidato-joao");
  const candidateB = toCandidateId("candidato-maria");
  const voter1 = toVoterHash("123.456.789-00");
  const voter2 = toVoterHash("987.654.321-00");
  const voter3 = toVoterHash("111.222.333-44");

  beforeEach(async () => {
    [owner, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("VotingSystem");
    contract = await Factory.deploy();
  });

  // ─── Deploy ──────────────────────────────────────────────────────────────────

  describe("Deploy", () => {
    it("define o deployer como owner", async () => {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("começa sem nenhuma eleição", async () => {
      expect(await contract.electionCount()).to.equal(0);
    });
  });

  // ─── Criar eleição ────────────────────────────────────────────────────────────

  describe("createElection", () => {
    it("cria uma eleição com sucesso", async () => {
      await contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito");

      const [title, cargo, isOpen, , total] = await contract.getElection(electionId);
      expect(title).to.equal("Eleição Prefeito 2024");
      expect(cargo).to.equal("Prefeito");
      expect(isOpen).to.be.false;
      expect(total).to.equal(0);
    });

    it("incrementa o contador de eleições", async () => {
      await contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito");
      expect(await contract.electionCount()).to.equal(1);
    });

    it("emite o evento ElectionCreated", async () => {
      await expect(
        contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito")
      )
        .to.emit(contract, "ElectionCreated")
        .withArgs(electionId, "Eleição Prefeito 2024", "Prefeito");
    });

    it("rejeita criar eleição duplicada", async () => {
      await contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito");
      await expect(
        contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito")
      ).to.be.revertedWith("VotingSystem: eleicao ja existe");
    });

    it("rejeita chamada de não-owner", async () => {
      await expect(
        contract
          .connect(other)
          .createElection(electionId, "Eleição Prefeito 2024", "Prefeito")
      ).to.be.revertedWith("VotingSystem: somente o owner pode chamar esta funcao");
    });
  });

  // ─── Abrir / Fechar ───────────────────────────────────────────────────────────

  describe("openElection / closeElection", () => {
    beforeEach(async () => {
      await contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito");
    });

    it("abre a eleição", async () => {
      await contract.openElection(electionId);
      const [, , isOpen] = await contract.getElection(electionId);
      expect(isOpen).to.be.true;
    });

    it("emite ElectionOpened", async () => {
      await expect(contract.openElection(electionId))
        .to.emit(contract, "ElectionOpened")
        .withArgs(electionId);
    });

    it("rejeita abrir eleição que não existe", async () => {
      const fakeId = toElectionId("nao-existe");
      await expect(contract.openElection(fakeId)).to.be.revertedWith(
        "VotingSystem: eleicao nao encontrada"
      );
    });

    it("rejeita abrir eleição já aberta", async () => {
      await contract.openElection(electionId);
      await expect(contract.openElection(electionId)).to.be.revertedWith(
        "VotingSystem: eleicao ja esta aberta"
      );
    });

    it("fecha a eleição", async () => {
      await contract.openElection(electionId);
      await contract.closeElection(electionId);
      const [, , isOpen] = await contract.getElection(electionId);
      expect(isOpen).to.be.false;
    });

    it("rejeita fechar eleição já fechada", async () => {
      await expect(contract.closeElection(electionId)).to.be.revertedWith(
        "VotingSystem: eleicao ja esta fechada"
      );
    });
  });

  // ─── Votar ────────────────────────────────────────────────────────────────────

  describe("castVote", () => {
    beforeEach(async () => {
      await contract.createElection(electionId, "Eleição Prefeito 2024", "Prefeito");
      await contract.openElection(electionId);
    });

    it("registra um voto com sucesso", async () => {
      await contract.castVote(electionId, voter1, candidateA);

      expect(await contract.getVoteCount(electionId, candidateA)).to.equal(1);
      expect(await contract.getTotalVotes(electionId)).to.equal(1);
    });

    it("registra votos para múltiplos candidatos", async () => {
      await contract.castVote(electionId, voter1, candidateA);
      await contract.castVote(electionId, voter2, candidateA);
      await contract.castVote(electionId, voter3, candidateB);

      expect(await contract.getVoteCount(electionId, candidateA)).to.equal(2);
      expect(await contract.getVoteCount(electionId, candidateB)).to.equal(1);
      expect(await contract.getTotalVotes(electionId)).to.equal(3);
    });

    it("registra voto em branco", async () => {
      await contract.castVote(electionId, voter1, BLANK_ID);
      expect(await contract.getVoteCount(electionId, BLANK_ID)).to.equal(1);
    });

    it("registra voto nulo", async () => {
      await contract.castVote(electionId, voter1, NULL_ID);
      expect(await contract.getVoteCount(electionId, NULL_ID)).to.equal(1);
    });

    it("emite evento VoteCast", async () => {
      await expect(contract.castVote(electionId, voter1, candidateA))
        .to.emit(contract, "VoteCast")
        .withArgs(electionId, voter1, candidateA, await getTimestamp());
    });

    it("marca o eleitor como tendo votado", async () => {
      await contract.castVote(electionId, voter1, candidateA);
      expect(await contract.checkHasVoted(electionId, voter1)).to.be.true;
    });

    it("eleitor que não votou retorna false", async () => {
      expect(await contract.checkHasVoted(electionId, voter2)).to.be.false;
    });

    it("rejeita voto duplo do mesmo eleitor", async () => {
      await contract.castVote(electionId, voter1, candidateA);
      await expect(
        contract.castVote(electionId, voter1, candidateB)
      ).to.be.revertedWith("VotingSystem: eleitor ja votou nesta eleicao");
    });

    it("rejeita voto em eleição fechada", async () => {
      await contract.closeElection(electionId);
      await expect(
        contract.castVote(electionId, voter1, candidateA)
      ).to.be.revertedWith("VotingSystem: eleicao nao esta aberta");
    });

    it("rejeita voto em eleição que não existe", async () => {
      const fakeId = toElectionId("nao-existe");
      await expect(
        contract.castVote(fakeId, voter1, candidateA)
      ).to.be.revertedWith("VotingSystem: eleicao nao encontrada");
    });

    it("rejeita voto de não-owner", async () => {
      await expect(
        contract.connect(other).castVote(electionId, voter1, candidateA)
      ).to.be.revertedWith("VotingSystem: somente o owner pode chamar esta funcao");
    });
  });

  // ─── Múltiplas eleições independentes ─────────────────────────────────────────

  describe("Múltiplas eleições", () => {
    const electionId2 = toElectionId("eleicao-2024-vereador");

    it("mantém contagens separadas por eleição", async () => {
      await contract.createElection(electionId, "Prefeito 2024", "Prefeito");
      await contract.createElection(electionId2, "Vereador 2024", "Vereador");
      await contract.openElection(electionId);
      await contract.openElection(electionId2);

      // voter1 vota na eleição de prefeito
      await contract.castVote(electionId, voter1, candidateA);
      // voter1 pode votar também na de vereador (são eleições diferentes)
      await contract.castVote(electionId2, voter1, candidateB);

      expect(await contract.getVoteCount(electionId, candidateA)).to.equal(1);
      expect(await contract.getVoteCount(electionId2, candidateA)).to.equal(0);
      expect(await contract.getVoteCount(electionId2, candidateB)).to.equal(1);
      expect(await contract.electionCount()).to.equal(2);
    });
  });
});

// Helper para pegar o timestamp do próximo bloco
async function getTimestamp(): Promise<number> {
  const block = await ethers.provider.getBlock("latest");
  return (block?.timestamp ?? 0) + 1;
}
