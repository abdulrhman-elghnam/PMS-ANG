import type { Person } from '../http/api.model';

export interface Profile extends Person {
  email: string;
  hasPassword: boolean;
  createdAt: string;
}
