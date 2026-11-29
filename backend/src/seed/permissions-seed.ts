import mongoose from 'mongoose';
import { env } from '../config/env';
import logger from '../config/logger';
import { ALL_PERMISSIONS } from '../types/permissions';
import { syncSystemRolePermissions } from './role-permissions';

async function seedPermissions() {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  try {
    const results = await syncSystemRolePermissions();
    for (const item of results) {
      logger.info(
        { role: item.name, action: item.action, permissions: item.totalPermissions },
        '🔐 Synced role permissions',
      );
    }
    logger.info(
      `✅ Permission seed complete across ${results.length} system roles (catalog size: ${ALL_PERMISSIONS.length})`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

void seedPermissions().catch((error) => {
  logger.error({ err: error }, '❌ Failed to seed permissions');
  process.exit(1);
});
