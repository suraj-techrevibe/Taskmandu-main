import { Role } from '../features/role/role.model';
import { ALL_PERMISSIONS } from '../types/permissions';

export interface SystemRoleSeed {
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
}

const HR_PERMISSIONS = [
  'dashboard:view',
  'users:view',
  'users:invite',
  'users:update',
  'users:delete',
  'roles:view',
  'employees:view',
  'employees:create',
  'employees:update',
  'employees:delete',
  'attendance:view',
  'attendance:manage',
  'tasks:view',
  'tasks:create',
  'tasks:update',
  'tasks:delete',
  'tasks:manage',
  'leaves:view',
  'leaves:approve',
  'leaves:request',
  'leaves:cancel',
  'leaves:configure',
  'calendar:view',
  'calendar:create',
  'calendar:update',
  'calendar:delete',
  'calendar:import',
  'holiday:manage',
  'holiday:office-toggle',
  'rosters:view',
  'rosters:manage',
  'onboarding:manage',
  'offboarding:view',
  'offboarding:manage',
  'recruitment:view',
  'recruitment:manage',
  'reports:view',
  'reports:export',
  'notes:view',
  'notes:manage',
  'chat:manage',
  'notifications:manage',
  'projects:view',
  'projects:create',
  'projects:update',
  'projects:delete',
  'projects:manage',
  'production:view',
  'production:manage',
  'departments:view',
  'departments:manage',
  'mcp:manage',
  'inventory:view',
  'inventory:create',
  'inventory:update',
  'inventory:delete',
];

const MANAGER_PERMISSIONS = [
  'dashboard:view',
  'employees:view',
  'attendance:view',
  'attendance:manage',
  'tasks:view',
  'tasks:create',
  'tasks:update',
  'tasks:manage',
  'leaves:view',
  'leaves:approve',
  'leaves:request',
  'leaves:cancel',
  'calendar:view',
  'calendar:create',
  'calendar:update',
  'holiday:office-toggle',
  'rosters:view',
  'rosters:manage',
  'offboarding:view',
  'recruitment:view',
  'reports:view',
  'notes:view',
  'notes:manage',
  'chat:manage',
  'notifications:manage',
  'projects:view',
  'projects:create',
  'projects:update',
  'projects:manage',
  'production:view',
  'departments:view',
  'inventory:view',
  'inventory:create',
  'inventory:update',
];

const TEAM_LEAD_PERMISSIONS = [
  'dashboard:view',
  'employees:view',
  'attendance:view',
  'tasks:view',
  'tasks:create',
  'tasks:update',
  'tasks:manage',
  'leaves:view',
  'leaves:approve',
  'leaves:request',
  'leaves:cancel',
  'calendar:view',
  'rosters:view',
  'reports:view',
  'notes:view',
  'notes:manage',
  'chat:manage',
  'notifications:manage',
  'projects:view',
  'projects:create',
  'projects:update',
  'departments:view',
  'inventory:view',
  'production:view',
];

const EMPLOYEE_PERMISSIONS = [
  'dashboard:view',
  'employees:view',
  'attendance:view',
  'tasks:view',
  'tasks:update',
  'leaves:view',
  'leaves:request',
  'leaves:cancel',
  'calendar:view',
  'rosters:view',
  'offboarding:view',
  'recruitment:view',
  'reports:view',
  'notes:view',
  'notes:manage',
  'chat:manage',
  'projects:view',
];

export const SYSTEM_ROLE_SEEDS: SystemRoleSeed[] = [
  {
    name: 'Super Admin',
    description: 'Full access to every module and permission in Taskmandu.',
    permissions: [...new Set(ALL_PERMISSIONS)],
    isSystem: true,
  },
  {
    name: 'HR',
    description: 'Manages people operations: users, invites, employees, attendance, leaves, onboarding and reports.',
    permissions: [...new Set(HR_PERMISSIONS)],
    isSystem: true,
  },
  {
    name: 'Manager',
    description: 'Department management: teams, tasks, attendance, leaves, projects, and inventory operations.',
    permissions: [...new Set(MANAGER_PERMISSIONS)],
    isSystem: true,
  },
  {
    name: 'Team Lead',
    description: 'Team coordination: daily task tracking, reviews, leave approvals, and team announcements.',
    permissions: [...new Set(TEAM_LEAD_PERMISSIONS)],
    isSystem: true,
  },
  {
    name: 'Employee',
    description: 'Default role for all staff: self-service view of attendance, tasks, leaves, rosters and reports.',
    permissions: [...new Set(EMPLOYEE_PERMISSIONS)],
    isSystem: true,
  },
];

export interface RoleSyncResult {
  name: string;
  action: 'created' | 'updated' | 'unchanged';
  totalPermissions: number;
}

/**
 * Non-destructively ensures every system role exists and includes all permissions
 * defined in SYSTEM_ROLE_SEEDS while preserving any custom permissions already granted.
 */
export async function syncSystemRolePermissions(): Promise<RoleSyncResult[]> {
  const results: RoleSyncResult[] = [];

  for (const seedRole of SYSTEM_ROLE_SEEDS) {
    const existing = await Role.findOne({ name: seedRole.name });
    if (!existing) {
      await Role.create(seedRole);
      results.push({
        name: seedRole.name,
        action: 'created',
        totalPermissions: seedRole.permissions.length,
      });
      continue;
    }

    const beforeCount = existing.permissions.length;
    const merged = [...new Set([...existing.permissions, ...seedRole.permissions])];
    const changed = merged.length !== beforeCount || !existing.isSystem;

    if (changed) {
      await Role.updateOne(
        { _id: existing._id },
        {
          $addToSet: { permissions: { $each: seedRole.permissions } },
          $set: { isSystem: true },
        },
      );
    }

    results.push({
      name: seedRole.name,
      action: changed ? 'updated' : 'unchanged',
      totalPermissions: merged.length,
    });
  }

  return results;
}
