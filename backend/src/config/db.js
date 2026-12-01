import mongoose from 'mongoose';
import dns from 'dns';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure .env is loaded
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Fix for Windows & Node.js DNS resolution of MongoDB Atlas SRV records (querySrv ECONNREFUSED)
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {
  // ignore if network interface restriction
}

let mongodInstance = null;

export async function connectDB() {
  let uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cafe_management';

  // Ensure default database name is appended if trailing slash provided
  if (uri.startsWith('mongodb+srv://') && uri.endsWith('/')) {
    uri = `${uri}cafe_management?retryWrites=true&w=majority`;
  }

  const mongooseOpts = {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 5000,
  };

  try {
    const maskedUri = uri.replace(/:([^:@]+)@/, ':****@');
    logger.info({ uri: maskedUri }, 'Connecting to MongoDB Atlas...');
    await mongoose.connect(uri, mongooseOpts);
    logger.info('Connected directly to MongoDB database');
    return;
  } catch (err) {
    logger.warn({ error: err.message }, 'Direct MongoDB Atlas connection failed. Checking fallback...');
  }

  // Resilient fallback to MongoMemoryServer
  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongodInstance = await MongoMemoryServer.create({
      binary: {
        downloadDir: path.resolve(__dirname, '../../.mongo-bin'),
      },
    });
    const memUri = mongodInstance.getUri();
    await mongoose.connect(memUri);
    logger.info({ memUri }, 'Connected to high-speed in-memory database');
  } catch (memErr) {
    logger.error({ error: memErr.message }, 'Database connection could not be established');
    throw memErr;
  }
}

export async function disconnectDB() {
  try {
    await mongoose.disconnect();
    if (mongodInstance) {
      await mongodInstance.stop();
    }
  } catch {
    // ignore
  }
}
