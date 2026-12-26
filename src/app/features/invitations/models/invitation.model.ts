import type { Named, Person } from '@core/http/api.model';

export interface Invitation {
  id: string;
  email: string;
  role: Named;
  invitedBy: Person | null;
  expiresAt: string;
  createdAt: string;
}

export interface SentInvitation extends Invitation {
  token: string;
  emailed: boolean;
}
