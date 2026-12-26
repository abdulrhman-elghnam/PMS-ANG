import type { Permission } from '@core/workspace/permission.model';
import type { Project } from '@core/workspace/workspace.model';

export interface ProjectDetails extends Project {
  permissions: Permission[];
}
