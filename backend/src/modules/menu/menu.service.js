import { MenuItem } from '../../models/MenuItem.model.js';
import { getRedisClient } from '../../config/redis.js';

const MENU_CACHE_KEY = 'cafe:menu:public';

export async function fetchPublicMenu() {
  const cache = getRedisClient();
  const cachedData = await cache.get(MENU_CACHE_KEY);
  if (cachedData) {
    try {
      return JSON.parse(cachedData);
    } catch {
      // Fall through on parsing error
    }
  }

  const items = await MenuItem.find({ isAvailable: true })
    .populate('recipe.ingredientId', 'name unit currentStock reorderLevel')
    .sort({ category: 1, name: 1 })
    .lean();

  await cache.set(MENU_CACHE_KEY, JSON.stringify(items), 'EX', 60);
  return items;
}

export async function fetchAllMenuItemsAdmin() {
  return MenuItem.find()
    .populate('recipe.ingredientId', 'name unit currentStock reorderLevel')
    .sort({ category: 1, name: 1 })
    .lean();
}

export async function createItem(data) {
  const item = await MenuItem.create(data);
  const cache = getRedisClient();
  await cache.del(MENU_CACHE_KEY);
  return item;
}

export async function updateItem(id, updates) {
  const item = await MenuItem.findByIdAndUpdate(id, updates, { new: true });
  const cache = getRedisClient();
  await cache.del(MENU_CACHE_KEY);
  return item;
}
