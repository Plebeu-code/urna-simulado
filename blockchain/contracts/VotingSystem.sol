// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * Sistema de Votação em Blockchain
 *
 * Arquitetura:
 * - O servidor (owner) registra eleições e candidatos on-chain
 * - Quando um eleitor vota na UI, o servidor registra o voto on-chain
 * - Cada eleitor é identificado por um hash do seu CPF (privacidade preservada)
 * - Qualquer pessoa pode verificar os resultados públicamente
 *
 * Garantias da blockchain:
 * - Votos não podem ser alterados depois de registrados
 * - Nenhum eleitor pode votar mais de uma vez por eleição
 * - Resultados são auditáveis por qualquer pessoa
 */
contract VotingSystem {
    // ─── Structs ───────────────────────────────────────────────────────────────

    struct Election {
        string title;
        string cargo;
        bool isOpen;
        bool exists;
        uint256 createdAt;
    }

    // ─── State ─────────────────────────────────────────────────────────────────

    address public owner;

    // electionId (bytes32 do ID do banco) => Election
    mapping(bytes32 => Election) public elections;

    // electionId => candidateId => contagem de votos
    mapping(bytes32 => mapping(bytes32 => uint256)) public voteCounts;

    // electionId => voterHash => já votou?
    mapping(bytes32 => mapping(bytes32 => bool)) public hasVoted;

    // electionId => total de votos
    mapping(bytes32 => uint256) public totalVotes;

    // lista de electionIds registrados (para iteração)
    bytes32[] public electionIds;

    // ─── Events ────────────────────────────────────────────────────────────────

    event ElectionCreated(bytes32 indexed electionId, string title, string cargo);
    event ElectionOpened(bytes32 indexed electionId);
    event ElectionClosed(bytes32 indexed electionId);
    event VoteCast(
        bytes32 indexed electionId,
        bytes32 indexed voterHash,
        bytes32 indexed candidateId,
        uint256 timestamp
    );

    // ─── Modifiers ─────────────────────────────────────────────────────────────

    modifier onlyOwner() {
        require(msg.sender == owner, "VotingSystem: somente o owner pode chamar esta funcao");
        _;
    }

    modifier electionExists(bytes32 electionId) {
        require(elections[electionId].exists, "VotingSystem: eleicao nao encontrada");
        _;
    }

    modifier electionIsOpen(bytes32 electionId) {
        require(elections[electionId].isOpen, "VotingSystem: eleicao nao esta aberta");
        _;
    }

    // ─── Constructor ───────────────────────────────────────────────────────────

    constructor() {
        owner = msg.sender;
    }

    // ─── Admin functions ───────────────────────────────────────────────────────

    /**
     * Registra uma nova eleição na blockchain.
     * @param electionId  bytes32 derivado do ID da eleição no banco (keccak256)
     * @param title       título da eleição
     * @param cargo       cargo disputado
     */
    function createElection(
        bytes32 electionId,
        string calldata title,
        string calldata cargo
    ) external onlyOwner {
        require(!elections[electionId].exists, "VotingSystem: eleicao ja existe");

        elections[electionId] = Election({
            title: title,
            cargo: cargo,
            isOpen: false,
            exists: true,
            createdAt: block.timestamp
        });

        electionIds.push(electionId);

        emit ElectionCreated(electionId, title, cargo);
    }

    /** Abre a eleição para receber votos. */
    function openElection(bytes32 electionId)
        external
        onlyOwner
        electionExists(electionId)
    {
        require(!elections[electionId].isOpen, "VotingSystem: eleicao ja esta aberta");
        elections[electionId].isOpen = true;
        emit ElectionOpened(electionId);
    }

    /** Encerra a eleição. Votos não podem mais ser adicionados. */
    function closeElection(bytes32 electionId)
        external
        onlyOwner
        electionExists(electionId)
    {
        require(elections[electionId].isOpen, "VotingSystem: eleicao ja esta fechada");
        elections[electionId].isOpen = false;
        emit ElectionClosed(electionId);
    }

    /**
     * Registra um voto on-chain.
     *
     * @param electionId   ID da eleição
     * @param voterHash    keccak256(cpf do eleitor) — preserva privacidade
     * @param candidateId  keccak256(id do candidato), ou keccak256("BLANK") ou keccak256("NULL")
     */
    function castVote(
        bytes32 electionId,
        bytes32 voterHash,
        bytes32 candidateId
    )
        external
        onlyOwner
        electionExists(electionId)
        electionIsOpen(electionId)
    {
        require(!hasVoted[electionId][voterHash], "VotingSystem: eleitor ja votou nesta eleicao");

        hasVoted[electionId][voterHash] = true;
        voteCounts[electionId][candidateId] += 1;
        totalVotes[electionId] += 1;

        emit VoteCast(electionId, voterHash, candidateId, block.timestamp);
    }

    // ─── View functions ────────────────────────────────────────────────────────

    /** Retorna quantos votos um candidato recebeu em uma eleição. */
    function getVoteCount(bytes32 electionId, bytes32 candidateId)
        external
        view
        returns (uint256)
    {
        return voteCounts[electionId][candidateId];
    }

    /** Retorna o total de votos de uma eleição. */
    function getTotalVotes(bytes32 electionId) external view returns (uint256) {
        return totalVotes[electionId];
    }

    /** Verifica se um eleitor (hash) já votou em uma eleição. */
    function checkHasVoted(bytes32 electionId, bytes32 voterHash)
        external
        view
        returns (bool)
    {
        return hasVoted[electionId][voterHash];
    }

    /** Retorna dados públicos de uma eleição. */
    function getElection(bytes32 electionId)
        external
        view
        returns (
            string memory title,
            string memory cargo,
            bool isOpen,
            uint256 createdAt,
            uint256 total
        )
    {
        Election storage e = elections[electionId];
        return (e.title, e.cargo, e.isOpen, e.createdAt, totalVotes[electionId]);
    }

    /** Quantidade total de eleições registradas. */
    function electionCount() external view returns (uint256) {
        return electionIds.length;
    }
}
