# Contributing to Urna Simulado

Thank you for your interest in contributing! This guide covers everything you need to get started.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Commit Convention](#commit-convention)
- [Pull Request Guidelines](#pull-request-guidelines)
- [Smart Contract Changes](#smart-contract-changes)
- [Reporting Issues](#reporting-issues)

---

## Code of Conduct

Be respectful and constructive. Harassment, discrimination, or toxic behavior will not be tolerated.

---

## Getting Started

1. **Fork** the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-user>/urna-simulado.git
   cd urna-simulado
   ```

2. **Install dependencies:**
   ```bash
   npm install
   cd blockchain && npm install && cd ..
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your local values
   ```

4. **Set up the database:**
   ```bash
   npx prisma migrate dev
   npx tsx prisma/seed.ts
   ```

5. **Start the local blockchain node (Terminal 1):**
   ```bash
   cd blockchain
   npx hardhat node
   ```

6. **Deploy the contract (Terminal 2):**
   ```bash
   cd blockchain
   npm run deploy:local
   # Copy the printed contract address to NEXT_PUBLIC_CONTRACT_ADDRESS in .env
   ```

7. **Start the Next.js dev server (Terminal 3):**
   ```bash
   npm run dev
   ```

---

## Development Workflow

- Always branch off from `main`.
- Use short, descriptive branch names: `feat/feature-name`, `fix/bug-description`, `docs/what-you-changed`.
- Keep each branch focused on a single concern.
- Run type checking before opening a PR:
  ```bash
  npx tsc --noEmit
  ```
- Run smart contract tests if you touched anything in `blockchain/`:
  ```bash
  cd blockchain && npx hardhat test
  ```

---

## Commit Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | When to use |
|--------|-------------|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `docs:` | Documentation only |
| `refactor:` | Code change that's neither feat nor fix |
| `test:` | Adding or updating tests |
| `chore:` | Build, config, tooling |
| `ci:` | CI/CD changes |

Examples:
```
feat: add voter eligibility check by cidade/UF
fix: resolve nonce expiry after hot-reload
docs: document smart contract audit flow
```

---

## Pull Request Guidelines

- Open an issue **before** submitting a PR with significant changes.
- Fill in the PR template completely.
- PRs should be small and focused — prefer multiple small PRs over one large one.
- All CI checks must pass before review.
- At least one maintainer approval is required to merge.

---

## Smart Contract Changes

Any changes to `blockchain/contracts/VotingSystem.sol` require:

1. Updated tests in `blockchain/test/` covering the new behavior.
2. All 25+ existing tests still passing.
3. A note in the PR description explaining the on-chain impact (storage changes, event changes, ABI breaks).

> **Breaking ABI changes** require a new contract deployment and migration plan.

---

## Reporting Issues

Use the [issue templates](.github/ISSUE_TEMPLATE/) to report bugs or request features. Please include:

- Your environment (OS, Node version, browser/MetaMask version)
- Steps to reproduce
- Expected vs. actual behavior

---

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
