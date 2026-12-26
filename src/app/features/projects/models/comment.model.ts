import type { Person } from '@core/http/api.model';

export interface Comment {
  id: string;
  taskId: string;
  body: string;
  author: Person | null;
  createdAt: string;
  editedAt: string | null;
}
