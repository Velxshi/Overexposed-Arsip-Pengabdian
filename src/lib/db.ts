import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaUrl?: string;
};

function normalizePgConnectionString(
  rawUrl: string | undefined,
): string | undefined {
  if (!rawUrl) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    const sslmode = parsed.searchParams.get("sslmode");
    if (
      (sslmode === "prefer" ||
        sslmode === "require" ||
        sslmode === "verify-ca") &&
      !parsed.searchParams.has("uselibpqcompat")
    ) {
      parsed.searchParams.set("sslmode", "verify-full");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function createClient(connectionString: string | undefined) {
  const adapter = new PrismaPg({
    connectionString: normalizePgConnectionString(connectionString),
  });
  return new PrismaClient({ adapter });
}

const currentUrl = process.env.DATABASE_URL;

if (
  process.env.NODE_ENV !== "production" &&
  globalForPrisma.prisma &&
  globalForPrisma.prismaUrl !== currentUrl
) {
  void globalForPrisma.prisma.$disconnect().catch(() => {});
  globalForPrisma.prisma = undefined;
}

export const db = globalForPrisma.prisma ?? createClient(currentUrl);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaUrl = currentUrl;
}
