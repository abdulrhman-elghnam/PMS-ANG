import type { Named } from '@core/http/api.model';
import type { Permission } from '@core/workspace/permission.model';

export interface Role extends Named {
  isDefault: boolean;
  permissions: Permission[];
}

export interface PermissionInfo {
  key: Permission;
  description: string;
}
