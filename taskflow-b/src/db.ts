import { PrismaClient } from '@prisma/client';
import { BetterSqlite3Adapter } from '@prisma/adapter-better-sqlite3';

let client: PrismaClient | null = null;

export function initDB(): PrismaClient {
  if (!client) {
    const adapter = new BetterSqlite3Adapter('dev.db');
    client = new PrismaClient({ adapter });
  }
  return client;
}

export function getDB(): PrismaClient {
  if (!client) {
    throw new Error('Database not initialized. Call initDB() first.');
  }
  return client;
}

export async function closeDB(): Promise<void> {
  if (client) {
    await client.$disconnect();
    client = null;
  }
}
