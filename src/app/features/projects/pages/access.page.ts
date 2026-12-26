import { Component, computed, inject } from '@angular/core';
import { LucidePlus, LucideUsersRound, LucideX } from '@lucide/angular';
import { Session } from '@core/auth/session.service';
import type { Named } from '@core/http/api.model';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import { type Role, RoleList } from '@features/roles';
import { Add, type Addition } from '@shared/components/add.component';
import { Avatar } from '@shared/components/avatar.component';
import { Section } from '@shared/components/section.component';
import { type Choice, Select } from '@shared/components/select.component';
import { Waiting } from '@shared/components/waiting.component';
import { AccessRights, isDirect } from '../data-access/access-rights.service';
import { CurrentProject } from '../data-access/current-project.service';
import type { AccessKind, GivenRole } from '../models/access.model';

@Component({
  selector: 'app-access',
  imports: [Avatar, LucidePlus, LucideUsersRound, LucideX, Section, Select, Waiting],
  providers: [AccessRights],
  template: `
    <div class="page">
      @if (current.access.hasValue() && roles.roles.hasValue()) {
        <app-section [heading]="text().access.teams">
          @if (mayManage()) {
            <button actions type="button" class="btn btn-secondary" (click)="addTeam()">
              <svg lucidePlus size="20"></svg>
              {{ text().access.addTeam }}
            </button>
          }
          <ul class="divide-y divide-line">
            @for (row of teams(); track row.team.id) {
              <li class="person-row">
                <span class="tile"><svg lucideUsersRound size="18"></svg></span>
                <p class="one-line flex-1 font-medium">
                  <bdi>{{ row.team.name }}</bdi>
                </p>
                <app-select
                  kind="small"
                  [value]="row.team.role.id"
                  [choices]="row.choices"
                  [locked]="!mayManage()"
                  [label]="text().access.roleOf(row.team.name)"
                  (chosen)="give('teams', row.team.id, $event)"
                />
                @if (mayManage()) {
                  <button
                    type="button"
                    class="btn-icon"
                    [attr.aria-label]="text().removeName(row.team.name)"
                    (click)="remove('teams', row.team.id)"
                  >
                    <svg lucideX size="20"></svg>
                  </button>
                }
              </li>
            } @empty {
              <li class="px-4 py-3 text-ink-2">{{ text().access.noTeams }}</li>
            }
          </ul>
        </app-section>
        <app-section [heading]="text().access.people">
          @if (mayManage()) {
            <button actions type="button" class="btn btn-secondary" (click)="addPerson()">
              <svg lucidePlus size="20"></svg>
              {{ text().access.addPerson }}
            </button>
          }
          <ul class="divide-y divide-line">
            @for (row of people(); track row.person.id) {
              <li class="person-row">
                <app-avatar size="m" [person]="row.person" />
                <div class="min-w-0 flex-1">
                  <p class="one-line font-medium">
                    <bdi>{{ row.person.fullName }}</bdi>
                  </p>
                  <p class="truncate text-xs text-ink-2">{{ row.note }}</p>
                </div>
                <app-select
                  kind="small"
                  [value]="row.role"
                  [choices]="row.choices"
                  [locked]="row.locked"
                  [label]="text().access.roleOf(row.person.fullName)"
                  (chosen)="give('members', row.person.id, $event)"
                />
                @if (!row.locked) {
                  <button
                    type="button"
                    class="btn-icon"
                    [attr.aria-label]="text().removeName(row.person.fullName)"
                    (click)="remove('members', row.person.id)"
                  >
                    <svg lucideX size="20"></svg>
                  </button>
                } @else if (mayManage()) {
                  <span class="w-8 shrink-0"></span>
                }
              </li>
            }
          </ul>
        </app-section>
      } @else {
        <app-waiting [for]="[current.access, roles.roles]" />
      }
    </div>
  `,
})
export default class AccessPage {
  private readonly access = inject(AccessRights);
  private readonly dialogs = inject(Dialogs);
  private readonly language = inject(Language);
  private readonly messages = inject(Messages);
  private readonly session = inject(Session);
  protected readonly current = inject(CurrentProject);
  protected readonly roles = inject(RoleList);
  protected readonly text = this.language.text;

  protected readonly mayManage = computed(() => this.current.can('project.manage'));
  protected readonly teams = computed(() =>
    this.access.now().teams.map((team) => ({ team, choices: this.choicesWith(team.role) })),
  );
  protected readonly people = computed(() => {
    const { access, activity } = this.text();
    const me = this.session.me()?.id;
    const nameOf = ({ name }: Named) => this.language.role(name);
    const listed = (texts: string[]) => [...new Set(texts)].join(activity.together);

    return this.access.now().people.map((person) => {
      const direct = person.roles.find(isDirect);
      const others = person.roles.filter((role) => role !== direct);
      const locked = !this.mayManage() || !direct || person.id === me;
      if (!direct) {
        const choices = [{ value: '', text: listed(others.map(nameOf)) }];
        const note = listed(others.map((role) => this.sourceOf(role)));
        return { person, locked, note, role: '', choices };
      }
      const also = others.map((role) => `${this.sourceOf(role)}: ${nameOf(role)}`);
      const note = also.length ? listed(also) : access.onlyHere;
      return { person, locked, note, role: direct.id, choices: this.choicesWith(direct) };
    });
  });

  protected addTeam() {
    const { access, fields } = this.text();
    this.add('teams', { title: access.addTeam, label: fields.team, none: access.everyTeam });
  }

  protected addPerson() {
    const { access, fields } = this.text();
    this.add('members', { title: access.addPerson, label: fields.person, none: access.everyone });
  }

  protected give(kind: AccessKind, id: string, roleId: string) {
    const role = this.roles.find(roleId);
    if (role) void this.messages.attempt(() => this.access.change(kind, id, role));
  }

  protected remove(kind: AccessKind, id: string) {
    void this.messages.attempt(() => this.access.remove(kind, id));
  }

  private add(kind: AccessKind, texts: Pick<Addition, 'title' | 'label' | 'none'>) {
    void this.messages.attempt(async () => {
      const addition: Addition = {
        ...texts,
        action: this.text().access.add,
        choices: await this.access.outsiders(kind),
        roles: this.roles.choices(this.givable()),
        run: (id, role) => this.access.add(kind, id, role),
      };
      void this.dialogs.open(Add, addition);
    });
  }

  private sourceOf({ source, teamId }: GivenRole): string {
    const { fromTeam, fromWorkspace } = this.text().access;
    const team = this.access.now().teams.find(({ id }) => id === teamId);
    return source === 'team' && team ? fromTeam(team.name) : fromWorkspace;
  }

  private givable(current?: string): Role[] {
    return this.roles
      .givable((permission) => this.current.can(permission), current)
      .filter(({ id, permissions }) => id === current || permissions.includes('project.view'));
  }

  private choicesWith(role: Named): Choice[] {
    const choices = this.mayManage() ? this.roles.choices(this.givable(role.id)) : [];
    return choices.length ? choices : [{ value: role.id, text: this.language.role(role.name) }];
  }
}
