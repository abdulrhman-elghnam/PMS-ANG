import type { Person } from '@core/http/api.model';

export const CATEGORIES = ['todo', 'in_progress', 'done'] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRIORITIES = ['none', 'low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface Card {
  id: string;
  projectId: string;
  columnId: string;
  number: number;
  key: string;
  title: string;
  priority: Priority;
  position: number;
  dueDate: string | null;
  version: number;
  completedAt: string | null;
  assignees: Person[];
}
