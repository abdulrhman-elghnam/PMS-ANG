import { Service, computed, inject, signal } from '@angular/core';
import { load } from '@core/http/load.util';
import { Server } from '@core/http/server.service';
import type { Member } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import type { Team, TeamDetails } from '../models/team.model';

@Service({ autoProvided: false })
export class Teams {
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly asked = signal<string | undefined>(undefined);
  readonly all = load<Team[]>(() => this.workspaces.path('/teams'));
  readonly chosen = computed(
    () => this.asked() ?? (this.all.hasValue() ? this.all.value()[0]?.id : undefined),
  );
  readonly details = load<TeamDetails>(() => this.chosen() && `/teams/${this.chosen()}`);

  async create(name: string): Promise<TeamDetails> {
    const path = `${this.workspaces.path('/teams')}`;
    const team = await this.server.post<TeamDetails>(path, { name });
    this.all.reload();
    return team;
  }

  async rename({ id }: TeamDetails, name: string) {
    await this.server.patch(`/teams/${id}`, { name });
    this.reload();
  }

  async remove({ id }: TeamDetails) {
    await this.server.delete(`/teams/${id}`);
    this.all.reload();
  }

  async outsiders(team: TeamDetails): Promise<Member[]> {
    const inside = new Set(team.members.map(({ id }) => id));
    const members = await this.server.get<Member[]>(`${this.workspaces.path('/members')}`);
    return members.filter(({ id }) => !inside.has(id));
  }

  async addPerson({ id }: TeamDetails, person: string) {
    await this.server.put(`/teams/${id}/members/${person}`);
    this.reload();
  }

  async removePerson({ id }: TeamDetails, person: string) {
    await this.server.delete(`/teams/${id}/members/${person}`);
    this.reload();
  }

  private reload() {
    this.all.reload();
    this.details.reload();
  }
}
