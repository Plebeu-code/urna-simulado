-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "walletAddress" TEXT,
    "role" TEXT NOT NULL DEFAULT 'VOTER',
    "uf" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "cep" TEXT,
    "bairro" TEXT,
    "logradouro" TEXT,
    "photoUrl" TEXT,
    "bio" TEXT,
    "emailVerified" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("bairro", "bio", "cep", "cidade", "cpf", "createdAt", "email", "emailVerified", "id", "logradouro", "name", "passwordHash", "photoUrl", "role", "uf", "updatedAt") SELECT "bairro", "bio", "cep", "cidade", "cpf", "createdAt", "email", "emailVerified", "id", "logradouro", "name", "passwordHash", "photoUrl", "role", "uf", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_cpf_key" ON "User"("cpf");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_walletAddress_key" ON "User"("walletAddress");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
