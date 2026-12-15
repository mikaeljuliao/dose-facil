import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: ['../.env', '.env'] });

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL não está configurada. Copie .env.example para .env e inicie PostgreSQL.'
  );
}

export const prisma = new PrismaClient();
