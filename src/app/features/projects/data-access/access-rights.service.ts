import { Service, computed, inject } from '@angular/core';
import type { Named } from '@core/http/api.model';
import { Server } from '@core/http/server.service';
import type { Member } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import type { Choice } from '@shared/components/select.component';
import type { Access, AccessKind, GivenRole } from '../models/access.model';
import { CurrentProject } from './current-project.service';

@Service({ autoProvided: false })
export class AccessRights {
  private readonly current = inject(CurrentProject);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly now = computed<Access>(() => {
    const { access } = this.current;
    return access.hasValue() ? access.value() : { people: [], teams: [] };
  });

  async outsiders(kind: AccessKind): Promise<Choice[]> {
    const { people, teams } = this.now();
    const here = kind === 'teams' ? teams : people.filter(({ roles }) => roles.some(isDirect));
    const inside = new Set(here.map(({ id }) => id));
    const all = await this.server.get<(Named | Member)[]>(`${this.workspaces.path(`/${kind}`)}`);
    return all
      .filter(({ id }) => !inside.has(id))
      .map((one) => ({ value: one.id, text: 'fullName' in one ? one.fullName : one.name }));
  }

  async add(kind: AccessKind, id: string, roleId: string) {
    await this.server.put(this.pathOf(kind, id), { roleId });
    this.current.access.reload();
  }

  async change(kind: AccessKind, id: string, role: Named) {
    const before = this.now();
    this.current.access.set({
      teams: before.teams.map((team) => (team.id === id ? { ...team, role } : team)),
      people: before.people.map((person) =>
        person.id === id
          ? { ...person, roles: person.roles.map((given) => changed(given, role)) }
          : person,
      ),
    });
    try {
      await this.add(kind, id, role.id);
    } catch (error) {
      this.current.access.set(before);
      throw error;
    }
  }

  async remove(kind: AccessKind, id: string) {
    await this.server.delete(this.pathOf(kind, id));
    this.current.access.reload();
  }

  private pathOf(kind: AccessKind, id: string): string {
    return `${this.current.path(`/${kind}/${id}`)}`;
  }
}

export function isDirect({ source }: GivenRole): boolean {
  return source === 'project';
}

function changed(given: GivenRole, { id, name }: Named): GivenRole {
  return isDirect(given) ? { ...given, id, name } : given;
}
