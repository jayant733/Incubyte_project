import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole } from '@prisma/client';
import { logger } from './logger';

function daysFromNow(days: number, hour = 19, minute = 30): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, minute, 0, 0);
  return date;
}

export async function seedDatabase(client: PrismaClient, forceEvents = false): Promise<void> {
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 10);
  const userPasswordHash = await bcrypt.hash('UserPass123!', 10);

  await client.user.upsert({
    where: { email: 'admin@eventbooker.local' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@eventbooker.local',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  await client.user.upsert({
    where: { email: 'user@eventbooker.local' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@eventbooker.local',
      passwordHash: userPasswordHash,
      role: UserRole.USER,
    },
  });

  const existingEventCount = await client.event.count();
  if (!forceEvents && existingEventCount > 0) {
    return;
  }

  const sampleEvents = [
    {
      eventCode: 'PVR-IMAX-01',
      name: 'Interstellar: 10th Anniversary IMAX Laser',
      venue: 'PVR INOX Icon, Phoenix Palladium, Mumbai',
      category: 'theatre',
      dateTime: daysFromNow(2, 20, 0),
      ticketPrice: 650,
      seatsAvailable: 94,
    },
    {
      eventCode: 'CON-2027-01',
      name: 'Arijit Singh: One Night Only Live',
      venue: 'DY Patil Stadium, Navi Mumbai',
      category: 'concert',
      dateTime: daysFromNow(4, 19, 30),
      ticketPrice: 2499,
      seatsAvailable: 140,
    },
    {
      eventCode: 'PVR-4DX-02',
      name: 'Dune: Part Two — Director Cut 4DX',
      venue: 'PVR INOX Select CITYWALK, Saket, Delhi',
      category: 'theatre',
      dateTime: daysFromNow(5, 18, 45),
      ticketPrice: 580,
      seatsAvailable: 42,
    },
    {
      eventCode: 'SPT-IPL-03',
      name: 'Mumbai Derby T20 Floodlight Clash',
      venue: 'Wankhede Stadium, Marine Lines',
      category: 'sports',
      dateTime: daysFromNow(6, 19, 30),
      ticketPrice: 1850,
      seatsAvailable: 210,
    },
    {
      eventCode: 'THT-COM-04',
      name: 'Zakir Khan: Tathastu Special Live',
      venue: 'Shanmukhananda Auditorium, Sion',
      category: 'theatre',
      dateTime: daysFromNow(7, 20, 0),
      ticketPrice: 999,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CON-SUN-05',
      name: 'Sunburn Arena: Neon Horizon Tour',
      venue: 'Mahalaxmi Racecourse, Mumbai',
      category: 'concert',
      dateTime: daysFromNow(9, 17, 30),
      ticketPrice: 1799,
      seatsAvailable: 320,
    },
    {
      eventCode: 'CNF-AI-06',
      name: 'India AI & Full-Stack Summit 2027',
      venue: 'Jio World Convention Centre, BKC',
      category: 'conference',
      dateTime: daysFromNow(11, 9, 30),
      ticketPrice: 1499,
      seatsAvailable: 180,
    },
    {
      eventCode: 'PVR-LUX-07',
      name: 'Oppenheimer: 70mm Insignia Premiere',
      venue: 'PVR INOX Insignia, Ambience Mall, Gurugram',
      category: 'theatre',
      dateTime: daysFromNow(12, 21, 0),
      ticketPrice: 890,
      seatsAvailable: 28,
    },
    {
      eventCode: 'CON-IND-08',
      name: 'Prateek Kuhad: Silhouettes Acoustic',
      venue: 'Jayamahal Palace Grounds, Bengaluru',
      category: 'concert',
      dateTime: daysFromNow(14, 19, 0),
      ticketPrice: 1299,
      seatsAvailable: 115,
    },
    {
      eventCode: 'SPT-KBD-09',
      name: 'Pro Kabaddi League: Playoffs Night',
      venue: 'NSCI Dome, Worli, Mumbai',
      category: 'sports',
      dateTime: daysFromNow(16, 19, 45),
      ticketPrice: 750,
      seatsAvailable: 86,
    },
    {
      eventCode: 'THT-PRT-10',
      name: 'The Midnight Orchestra: Broadway Stage',
      venue: 'Nita Mukesh Ambani Cultural Centre (NMACC)',
      category: 'theatre',
      dateTime: daysFromNow(18, 19, 30),
      ticketPrice: 1600,
      seatsAvailable: 64,
    },
    {
      eventCode: 'CNF-DSN-11',
      name: 'Design Systems & Product Craft Con',
      venue: 'HITEX Exhibition Centre, Hyderabad',
      category: 'conference',
      dateTime: daysFromNow(20, 10, 0),
      ticketPrice: 1100,
      seatsAvailable: 150,
    },
    {
      eventCode: 'PVR-GOLD-12',
      name: 'Spider-Man: Beyond the Spider-Verse Premiere',
      venue: 'PVR INOX Laserplex, Orion Mall, Bengaluru',
      category: 'theatre',
      dateTime: daysFromNow(22, 18, 15),
      ticketPrice: 480,
      seatsAvailable: 75,
    },
    {
      eventCode: 'CON-RCK-13',
      name: 'Lollapalooza Weekend Warmup: Indie Stage',
      venue: 'Gymkhana Lawns, Pune',
      category: 'concert',
      dateTime: daysFromNow(25, 18, 0),
      ticketPrice: 1599,
      seatsAvailable: 200,
    },
    {
      eventCode: 'SPT-ISL-14',
      name: 'ISL Semi-Final: Mumbai City vs Bengaluru',
      venue: 'Mumbai Football Arena, Andheri',
      category: 'sports',
      dateTime: daysFromNow(28, 19, 30),
      ticketPrice: 600,
      seatsAvailable: 190,
    },
    {
      eventCode: 'CNF-CLD-15',
      name: 'Cloud Native & Distributed Systems Day',
      venue: 'Chennai Trade Centre, Nandambakkam',
      category: 'conference',
      dateTime: daysFromNow(30, 9, 0),
      ticketPrice: 950,
      seatsAvailable: 130,
    },
  ];

  if (forceEvents) {
    for (const event of sampleEvents) {
      await client.event.upsert({
        where: { eventCode: event.eventCode },
        update: {},
        create: event,
      });
    }
  } else {
    await client.event.createMany({
      data: sampleEvents,
      skipDuplicates: true,
    });
  }

  logger.info({ count: sampleEvents.length }, 'Database seeded with sample events');
}
