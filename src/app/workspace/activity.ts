import { Component, inject } from '@angular/core';
import { Language } from '../language/language';
import { EventList } from '../parts/event-list';
import { PageTop } from '../parts/page-top';
import { load, loadPages } from '../server/load';
import type { Entry, Team } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { RoleList } from './role-list';

@Component({
  selector: 'app-workspace-activity',
  imports: [EventList, PageTop],
  template: `
    <app-page-top [heading]="text().nav.activity" />
    <app-event-list [pages]="pages" [nameOf]="nameOf" />
  `,
})
export default class WorkspaceActivity {
  private readonly language = inject(Language);
  private readonly roles = inject(RoleList);
  private readonly workspaces = inject(Workspaces);
  private readonly teams = load<Team[]>(() => this.workspaces.path('/teams'));
  protected readonly text = this.language.text;

  protected readonly pages = loadPages<Entry>(() => {
    const path = this.workspaces.path('/activity');
    return path ? { path } : undefined;
  });

  protected readonly nameOf = (id: string) => {
    const role = this.roles.find(id);
    if (role) return this.language.role(role.name);
    return this.teams.hasValue()
      ? this.teams.value().find((team) => team.id === id)?.name
      : undefined;
  };
}
