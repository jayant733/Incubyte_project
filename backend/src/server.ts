import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/prisma';
import { seedDatabase } from './config/seedData';

const app = createApp();

async function startServer() {
  if (env.NODE_ENV !== 'test') {
    try {
      await seedDatabase(prisma, false);
    } catch (err) {
      logger.error({ err }, 'Startup seed failed');
    }
  }

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server started');
  });

  async function shutdown(signal: string): Promise<void> {
    logger.info({ signal }, 'Shutting down server');
    server.close(async () => {
      await prisma.$disconnect();
      logger.info('Database connection closed');
      process.exit(0);
    });
  }

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void startServer();
