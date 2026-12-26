import type { Person } from '@core/http/api.model';
import type { Card } from '@shared/models/card.model';

export interface Task extends Card {
  workspaceId: string;
  description: string;
  createdBy: Person | null;
  createdAt: string;
  updatedAt: string;
}
