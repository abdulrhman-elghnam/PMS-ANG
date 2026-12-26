import { Service, inject } from '@angular/core';
import type { Named } from '@core/http/api.model';
import { load } from '@core/http/load.util';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { RoleList } from '@features/roles';

@Service({ autoProvided: false })
export class Names {
  private readonly language = inject(Language);
  private readonly roles = inject(RoleList);
  private readonly workspaces = inject(Workspaces);
  private readonly teams = load<Named[]>(() => this.workspaces.path('/teams'));

  readonly of = (id: string): string | undefined => {
    const role = this.roles.find(id);
    if (role) return this.language.role(role.name);
    const teams = this.teams.hasValue() ? this.teams.value() : [];
    return teams.find((team) => team.id === id)?.name;
  };
}
