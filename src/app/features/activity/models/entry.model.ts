import type { Person } from '@core/http/api.model';

export interface Change {
  from: unknown;
  to: unknown;
}

export interface Entry {
  id: number;
  workspaceId: string;
  projectId: string | null;
  task: { id: string; key: string; title: string } | null;
  actor: Person | null;
  action: string;
  entityType: string;
  entityId: string;
  changes: Record<string, Change> | null;
  createdAt: string;
}
