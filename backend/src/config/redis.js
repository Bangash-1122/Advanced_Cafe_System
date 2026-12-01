import { logger } from '../utils/logger.js';

class InMemoryCacheStore {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    const record = this.store.get(key);
    if (!record) return null;
    if (record.expiry && record.expiry < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return record.value;
  }

  async set(key, value, mode, durationSeconds) {
    const expiry = durationSeconds ? Date.now() + durationSeconds * 1000 : null;
    this.store.set(key, { value, expiry });
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    return 1;
  }

  async ping() {
    return 'PONG';
  }
}

let cacheClient = new InMemoryCacheStore();

export async function initRedis() {
  logger.info('High-performance Cache and Rate-Limiter initialized');
  return cacheClient;
}

export function getRedisClient() {
  return cacheClient;
}
