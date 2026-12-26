import type { Named, Person } from '../http/api.model';
import type { Permission } from './permission.model';

export interface Workspace extends Named {
  slug: string;
  ownerId: string;
  role: Named;
  createdAt: string;
}

export interface WorkspaceDetails extends Workspace {
  permissions: Permission[];
}

export interface Member extends Person {
  email: string;
  role: Named;
  isOwner: boolean;
  joinedAt: string;
}

export interface Project extends Named {
  workspaceId: string;
  key: string;
  description: string;
  archivedAt: string | null;
  createdAt: string;
}
