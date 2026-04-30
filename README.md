<div align="center">

![Urna Simulado Banner](public/banner.png)

# Urna Simulado

[![CI](https://github.com/Plebeu-code/urna-simulado/actions/workflows/ci.yml/badge.svg)](https://github.com/Plebeu-code/urna-simulado/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-6d28d9.svg)](LICENSE)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity)](blockchain/contracts/VotingSystem.sol)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![Ethereum](https://img.shields.io/badge/Ethereum-Hardhat-3C3C3D?logo=ethereum)](https://hardhat.org)

**Réplica da urna eletrônica brasileira com votos registrados em smart contract na blockchain Ethereum.**  
Cada voto é gravado de forma imutável e auditável publicamente — sem depender do servidor.

</div>

---

## Como funciona

```
Eleitor conecta MetaMask  →  assina mensagem (sem gas)  →  sessão JWT criada
                                        ↓
                               Vota na urna (interface TSE)
                                        ↓
              Voto salvo no banco  →  servidor assina tx Ethereum
                                        ↓
                          Smart contract registra voto on-chain
                                        ↓
                       Comprovante: txHash + bloco + contrato
```

> **Privacidade:** o voto é gravado como `keccak256(SHA-256(userId|electionId|secret))` — nem o servidor consegue associar um voto a um eleitor.

---

## Demo

| Tela | Descrição |
|------|-----------|
| **Urna** | Interface idêntica à urna do TSE — teclado numérico, confirmação, voto em branco |
| **Comprovante** | Exibe o hash da transação e o bloco Ethereum do voto |
| **Verificação pública** | Qualquer pessoa pode auditar `/verificar/[id]` sem login |

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend + API | Next.js 14 (App Router) |
| Blockchain | Solidity · Hardhat · Ethers.js v6 |
| Banco | Prisma + SQLite |
| Auth | MetaMask (SIWE) + JWT |
| Estilo | Tailwind CSS · Framer Motion |

---

## Pré-requisitos

- Node.js 18+
- npm 9+
- MetaMask (extensão de browser)

## Instalação

```bash
# Clone o repositório
git clone https://github.com/Plebeu-code/urna-simulado.git
cd urna-simulado

# Instale as dependências da aplicação
npm install

# Instale as dependências do projeto blockchain
cd blockchain && npm install && cd ..

# Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com seus valores

# Crie o banco e rode as migrations
npx prisma migrate dev

# Crie o usuário admin
npx tsx prisma/seed.ts
```

## Rodando localmente

**Terminal 1 — Nó Hardhat (blockchain local):**
```bash
cd blockchain
npx hardhat node
```

**Terminal 2 — Deploy do contrato:**
```bash
cd blockchain
npm run deploy:local
# Copie o endereço gerado para NEXT_PUBLIC_CONTRACT_ADDRESS no .env
```

**Terminal 3 — Next.js:**
```bash
npm run dev
```

**Sincronizar eleições existentes com a blockchain:**
```bash
npx tsx prisma/sync-blockchain.ts
```

Acesse `http://localhost:3000`

---

## Estrutura do projeto

```
├── app/
│   ├── (public)/          # Landing, login, cadastro, verificação
│   ├── (voter)/           # Eleições e urna (eleitor)
│   ├── (admin)/           # Painel administrativo
│   └── api/               # Rotas da API
├── blockchain/
│   ├── contracts/         # VotingSystem.sol
│   ├── scripts/           # Deploy
│   └── test/              # Testes Hardhat (25 casos)
├── lib/
│   ├── blockchain/        # service.ts — integração Ethers.js
│   └── use-metamask.ts    # Hook React para auth com MetaMask
└── prisma/
    └── schema.prisma
```

---

## Smart Contract

**`VotingSystem.sol`** — principais funções:

| Função | Acesso | Descrição |
|--------|--------|-----------|
| `createElection` | owner | Registra uma eleição |
| `openElection` | owner | Abre para votos |
| `closeElection` | owner | Encerra a eleição |
| `castVote` | owner | Grava um voto (servidor assina) |
| `getTotalVotes` | público | Total de votos de uma eleição |
| `getVoteCount` | público | Votos de um candidato específico |
| `getElection` | público | Dados da eleição |

---

## Deploy na Sepolia (testnet)

```bash
# Configure no .env da raiz e em blockchain/.env:
BLOCKCHAIN_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/SUA_KEY
BLOCKCHAIN_PRIVATE_KEY=0xSUA_CHAVE_PRIVADA
NEXT_PUBLIC_EXPLORER_URL=https://sepolia.etherscan.io

# Deploy
cd blockchain
npm run deploy:sepolia

# Verifique o contrato
npx hardhat verify --network sepolia <ENDEREÇO>
```

---

## Testes

```bash
# Testes do smart contract (25 casos)
cd blockchain
npx hardhat test
```

---

## Contribuindo

Contribuições são bem-vindas! Leia o [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir um PR.  
Abra uma issue antes de enviar mudanças grandes.

---

## Licença

MIT — veja [LICENSE](LICENSE).
