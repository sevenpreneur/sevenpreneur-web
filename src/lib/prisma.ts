import { PrismaClient } from "@prisma/client";

// Reuse one PrismaClient across dev hot reloads to avoid exhausting the DB pooler.
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default function GetPrismaClient() {
  return prisma;
}
