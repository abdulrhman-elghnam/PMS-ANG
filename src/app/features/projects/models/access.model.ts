import type { Named, Person } from '@core/http/api.model';

export type AccessKind = 'teams' | 'members';

export interface GivenRole extends Named {
  source: 'workspace' | 'project' | 'team';
  teamId: string | null;
}

export interface Access {
  people: (Person & { roles: GivenRole[] })[];
  teams: (Named & { role: Named })[];
}
