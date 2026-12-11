import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 12);
  const userPasswordHash = await bcrypt.hash('UserPass123!', 12);

  await prisma.user.upsert({
    where: { email: 'admin@eventbooker.local' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@eventbooker.local',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@eventbooker.local' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@eventbooker.local',
      passwordHash: userPasswordHash,
      role: UserRole.USER,
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Neon Horizon Live',
      venue: 'Starlight Amphitheatre',
      category: 'concert',
      dateTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      ticketPrice: 75.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-2027-02',
      name: 'Full-Stack Architecture Summit',
      venue: 'TechHub Convention Hall',
      category: 'conference',
      dateTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      ticketPrice: 149.0,
      seatsAvailable: 300,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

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
