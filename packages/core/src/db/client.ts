import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __wrappedPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.__wrappedPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__wrappedPrisma = prisma;
}
