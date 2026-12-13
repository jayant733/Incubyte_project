import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../src/config/seedData';

const prisma = new PrismaClient();

async function main() {
  await seedDatabase(prisma, true);
  console.log('Database seeded successfully');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
