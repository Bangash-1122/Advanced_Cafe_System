import http from 'http';
import dotenv from 'dotenv';
dotenv.config();

import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { initRedis } from './config/redis.js';
import { initSocketServer } from './sockets/socket.server.js';
import { logger } from './utils/logger.js';
import { Table } from './models/Table.model.js';
import { runSeed } from './seed.js';

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    await connectDB();
    await initRedis();

    const count = await Table.countDocuments();
    if (count === 0) {
      logger.info('Database empty. Automatically populating initial seed data...');
      await runSeed();
    }

    const app = createApp();
    const server = http.createServer(app);
    initSocketServer(server);

    server.listen(PORT, () => {
      logger.info(`Café Management Server running at http://localhost:${PORT}`);
      logger.info(`Health check active at http://localhost:${PORT}/health`);
    });
  } catch (err) {
    logger.error({ err: err.message }, 'Server failed to start');
    process.exit(1);
  }
}

bootstrap();
