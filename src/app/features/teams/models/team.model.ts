import type { Named, Person } from '@core/http/api.model';

export interface Team extends Named {
  memberCount: number;
}

export interface TeamDetails extends Named {
  workspaceId: string;
  members: Person[];
}
