import { READING_POOL } from './dailyReading.js';

// Any reading from the daily pool, for the /random permalink: the same pool
// the home page's "Random topic" shortcut draws from.
export function getRandomReading(random = Math.random) {
  if (READING_POOL.length === 0) return null;
  return READING_POOL[Math.floor(random() * READING_POOL.length) % READING_POOL.length];
}
