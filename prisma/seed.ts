import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@urna.local";
  const adminPassword = "admin123";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Administrador",
      email: adminEmail,
      cpf: "00000000000",
      passwordHash,
      role: "ADMIN",
      uf: "SP",
      cidade: "São Paulo",
      emailVerified: new Date(),
    },
  });

  console.log("✓ Admin criado/encontrado:", admin.email);
  console.log("  senha:", adminPassword);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
