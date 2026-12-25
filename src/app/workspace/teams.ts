import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LucideChevronRight,
  LucidePencil,
  LucidePlus,
  LucideUserPlus,
  LucideUsersRound,
  LucideX,
} from '@lucide/angular';
import { Language } from '../language/language';
import { Add, type Addition } from '../parts/add';
import { Avatar } from '../parts/avatar';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { PageTop } from '../parts/page-top';
import { Section } from '../parts/section';
import { Waiting } from '../parts/waiting';
import { load } from '../server/load';
import { Messages } from '../server/messages';
import { Server } from '../server/server';
import type { Member, Person, Team, TeamDetails } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { NameDialog, type Naming } from './name-dialog';

@Component({
  selector: 'app-teams',
  imports: [
    Avatar,
    LucideChevronRight,
    LucidePencil,
    LucidePlus,
    LucideUserPlus,
    LucideUsersRound,
    LucideX,
    PageTop,
    RouterLink,
    Section,
    Waiting,
  ],
  template: `
    <app-page-top [heading]="text().nav.teams" [back]="team() ? workspaces.link('teams') : ''">
      @if (mayManage()) {
        <button actions type="button" class="btn btn-primary" (click)="create()">
          <svg lucidePlus size="20"></svg>
          {{ text().teams.new }}
        </button>
      }
    </app-page-top>
    <div class="page md:flex md:items-start">
      @if (!teams.hasValue()) {
        <app-waiting [for]="teams" />
      } @else if (!teams.value().length) {
        <p class="text-ink-2">{{ text().teams.empty }}</p>
      } @else {
        <app-section
          class="w-95 shrink-0 max-lg:w-56 max-md:w-auto"
          [class.max-md:hidden]="team()"
          [heading]="text().teams.all"
        >
          <ul class="divide-y divide-line">
            @for (item of teams.value(); track item.id) {
              <li
                class="row-link flex h-15 items-center gap-3 px-4"
                [class.md:bg-brand-soft]="item.id === chosen()"
              >
                <span class="tile" [class.md:bg-panel]="item.id === chosen()">
                  <svg lucideUsersRound size="18"></svg>
                </span>
                <div class="min-w-0 flex-1">
                  <a
                    class="one-line font-medium"
                    [routerLink]="workspaces.link('teams')"
                    [queryParams]="{ team: item.id }"
                    [attr.aria-current]="item.id === chosen() ? 'true' : null"
                  >
                    <bdi>{{ item.name }}</bdi>
                  </a>
                  <p class="text-xs text-ink-2">{{ text().people(item.memberCount) }}</p>
                </div>
                <svg lucideChevronRight size="16" class="text-ink-3 rtl:-scale-x-100"></svg>
              </li>
            }
          </ul>
        </app-section>
        <div class="min-w-0 flex-1" [class.max-md:hidden]="!team()">
          @if (details.hasValue()) {
            <app-section [heading]="details.value().name">
              @if (mayManage()) {
                <div actions class="-my-0.5 flex gap-2">
                  <button type="button" class="btn btn-secondary" (click)="rename()">
                    <svg lucidePencil size="20"></svg>
                    <span class="md:max-lg:sr-only">{{ text().rename }}</span>
                  </button>
                  <button type="button" class="btn btn-secondary" (click)="addPerson()">
                    <svg lucideUserPlus size="20"></svg>
                    <span class="max-lg:sr-only">{{ text().teams.addPerson }}</span>
                  </button>
                </div>
              }
              <ul class="divide-y divide-line">
                @for (person of details.value().members; track person.id) {
                  <li class="flex h-13 items-center gap-3 px-4">
                    <app-avatar [person]="person" />
                    <span class="one-line flex-1">
                      <bdi>{{ person.fullName }}</bdi>
                    </span>
                    @if (mayManage()) {
                      <button
                        type="button"
                        class="btn-icon"
                        [attr.aria-label]="text().removeName(person.fullName)"
                        (click)="removePerson(person)"
                      >
                        <svg lucideX size="20"></svg>
                      </button>
                    }
                  </li>
                } @empty {
                  <li class="px-4 py-3 text-ink-2">{{ text().teams.emptyTeam }}</li>
                }
              </ul>
            </app-section>
            <p class="mt-4 text-ink-2">{{ text().teams.text }}</p>
            @if (mayManage()) {
              <button type="button" class="btn btn-danger mt-4" (click)="remove()">
                {{ text().teams.delete }}
              </button>
            }
          } @else {
            <app-waiting [for]="details" />
          }
        </div>
      }
    </div>
  `,
})
export default class Teams {
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  protected readonly text = inject(Language).text;
  protected readonly workspaces = inject(Workspaces);

  readonly team = input<string>();

  protected readonly mayManage = computed(() => this.workspaces.can('team.manage'));
  protected readonly teams = load<Team[]>(() => this.workspaces.path('/teams'));
  protected readonly chosen = computed(
    () => this.team() ?? (this.teams.hasValue() ? this.teams.value()[0]?.id : undefined),
  );
  protected readonly details = load<TeamDetails>(() => this.chosen() && `/teams/${this.chosen()}`);

  protected create() {
    const { teams } = this.text();
    const naming: Naming = {
      title: teams.new,
      action: teams.action,
      name: '',
      most: 100,
      run: async (name) => {
        const path = `${this.workspaces.path('/teams')}`;
        const { id } = await this.server.post<TeamDetails>(path, { name });
        this.teams.reload();
        await this.open(id);
      },
    };
    void this.dialogs.open(NameDialog, naming);
  }

  protected rename() {
    const naming: Naming = {
      title: this.text().teams.renameTitle,
      action: this.text().rename,
      name: this.details.value()?.name ?? '',
      most: 100,
      run: async (name) => {
        await this.server.patch(`/teams/${this.chosen()}`, { name });
        this.reload();
      },
    };
    void this.dialogs.open(NameDialog, naming);
  }

  protected addPerson() {
    void this.messages.attempt(async () => {
      const team = this.chosen();
      const already = new Set(this.details.value()?.members.map(({ id }) => id));
      const members = await this.server.get<Member[]>(`${this.workspaces.path('/members')}`);
      const { fields, teams } = this.text();
      const addition: Addition = {
        title: teams.addPerson,
        label: fields.person,
        action: teams.add,
        none: teams.everyone,
        choices: members
          .filter(({ id }) => !already.has(id))
          .map(({ id, fullName }) => ({ value: id, text: fullName })),
        run: (person) => this.server.put(`/teams/${team}/members/${person}`),
      };
      if (await this.dialogs.open(Add, addition)) this.reload();
    });
  }

  protected removePerson({ id }: Person) {
    void this.messages.attempt(async () => {
      await this.server.delete(`/teams/${this.chosen()}/members/${id}`);
      this.reload();
    });
  }

  protected async remove() {
    const { deleteName, teams } = this.text();
    const question: Question = {
      title: deleteName(this.details.value()?.name ?? ''),
      details: teams.deleteText,
      action: teams.delete,
      run: () => this.server.delete(`/teams/${this.chosen()}`),
    };
    if (!(await this.dialogs.open(Confirm, question))) return;
    this.teams.reload();
    await this.open();
  }

  private open(team?: string) {
    return this.router.navigate(this.workspaces.link('teams'), { queryParams: { team } });
  }

  private reload() {
    this.teams.reload();
    this.details.reload();
  }
}
