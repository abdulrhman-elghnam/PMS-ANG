import type { Entry } from '@features/activity';

export interface Notification extends Entry {
  reason: 'assigned' | 'mentioned' | 'commented' | 'status_changed' | 'due_soon';
  readAt: string | null;
}
