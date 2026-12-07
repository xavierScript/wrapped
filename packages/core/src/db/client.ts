import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __wrappedPrisma?: PrismaClient;
};

/**
 * Ensures Supabase Transaction Pooler URLs (port 6543 / pooler.supabase.com)
 * always carry `pgbouncer=true` so Prisma disables prepared statements and
 * avoids Postgres `42P05` ("prepared statement already exists") collisions.
 */
export function normalizeDatabaseUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl || !rawUrl.trim()) return undefined;
  try {
    const parsed = new URL(rawUrl);
    const isSupabasePooler =
      parsed.hostname.includes("pooler.supabase.com") || parsed.port === "6543";
    if (isSupabasePooler) {
      if (!parsed.searchParams.has("pgbouncer")) {
        parsed.searchParams.set("pgbouncer", "true");
      }
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", "5");
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const normalizedDatabaseUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);

export const prisma: PrismaClient =
  globalForPrisma.__wrappedPrisma ??
  new PrismaClient({
    ...(normalizedDatabaseUrl
      ? { datasources: { db: { url: normalizedDatabaseUrl } } }
      : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__wrappedPrisma = prisma;
}
