import mongoose from 'mongoose';
import { env } from '../config/env';
import logger from '../config/logger';
import { importHolidays } from '../features/holiday/holiday.service';
import official2083Records from './calendar.2083.official.json';

/**
 * Non-destructive calendar seed. Unlike `npm run seed`, this command only
 * upserts official calendar records and never clears application collections.
 */
async function seedCalendar(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    const result = await importHolidays(official2083Records as Array<Record<string, unknown>>, 'system-calendar-seed');
    logger.info({ result }, '✅ Official BS 2083 calendar seeded');
  } finally {
    await mongoose.disconnect();
  }
}

seedCalendar().catch((error) => {
  logger.error({ err: error }, '❌ Calendar seed failed');
  process.exitCode = 1;
});
