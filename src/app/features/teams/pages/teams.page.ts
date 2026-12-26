import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LucideChevronRight,
  LucidePencil,
  LucidePlus,
  LucideUserPlus,
  LucideUsersRound,
  LucideX,
} from '@lucide/angular';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { Add, type Addition } from '@shared/components/add.component';
import { Avatar } from '@shared/components/avatar.component';
import { Confirm, type Question } from '@shared/components/confirm.component';
import { NameDialog, type Naming } from '@shared/components/name-dialog.component';
import { PageTop } from '@shared/components/page-top.component';
import { Section } from '@shared/components/section.component';
import { Waiting } from '@shared/components/waiting.component';
import { Teams } from '../data-access/teams.service';
import type { TeamDetails } from '../models/team.model';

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
  providers: [Teams],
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
      @if (!teams.all.hasValue()) {
        <app-waiting [for]="teams.all" />
      } @else if (!teams.all.value().length) {
        <p class="text-ink-2">{{ text().teams.empty }}</p>
      } @else {
        <app-section
          class="w-95 shrink-0 max-lg:w-56 max-md:w-auto"
          [class.max-md:hidden]="team()"
          [heading]="text().teams.all"
        >
          <ul class="divide-y divide-line">
            @for (item of teams.all.value(); track item.id) {
              <li
                class="row-link flex h-15 items-center gap-3 px-4"
                [class.md:bg-brand-soft]="item.id === teams.chosen()"
              >
                <span class="tile" [class.md:bg-panel]="item.id === teams.chosen()">
                  <svg lucideUsersRound size="18"></svg>
                </span>
                <div class="min-w-0 flex-1">
                  <a
                    class="one-line font-medium"
                    [routerLink]="workspaces.link('teams')"
                    [queryParams]="{ team: item.id }"
                    [attr.aria-current]="item.id === teams.chosen() ? 'true' : null"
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
          @if (teams.details.hasValue()) {
            @let shown = teams.details.value();
            <app-section [heading]="shown.name">
              @if (mayManage()) {
                <div actions class="-my-0.5 flex gap-2">
                  <button type="button" class="btn btn-secondary" (click)="rename(shown)">
                    <svg lucidePencil size="20"></svg>
                    <span class="md:max-lg:sr-only">{{ text().rename }}</span>
                  </button>
                  <button type="button" class="btn btn-secondary" (click)="addPerson(shown)">
                    <svg lucideUserPlus size="20"></svg>
                    <span class="max-lg:sr-only">{{ text().teams.addPerson }}</span>
                  </button>
                </div>
              }
              <ul class="divide-y divide-line">
                @for (person of shown.members; track person.id) {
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
                        (click)="removePerson(shown, person.id)"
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
              <button type="button" class="btn btn-danger mt-4" (click)="remove(shown)">
                {{ text().teams.delete }}
              </button>
            }
          } @else {
            <app-waiting [for]="teams.details" />
          }
        </div>
      }
    </div>
  `,
})
export default class TeamsPage {
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly router = inject(Router);
  protected readonly teams = inject(Teams);
  protected readonly text = inject(Language).text;
  protected readonly workspaces = inject(Workspaces);

  readonly team = input<string>();

  protected readonly mayManage = computed(() => this.workspaces.can('team.manage'));

  constructor() {
    effect(() => this.teams.asked.set(this.team()));
  }

  protected create() {
    const { teams } = this.text();
    const naming: Naming = {
      title: teams.new,
      action: teams.action,
      name: '',
      most: 100,
      run: async (name) => {
        const { id } = await this.teams.create(name);
        await this.open(id);
      },
    };
    void this.dialogs.open(NameDialog, naming);
  }

  protected rename(team: TeamDetails) {
    const naming: Naming = {
      title: this.text().teams.renameTitle,
      action: this.text().rename,
      name: team.name,
      most: 100,
      run: (name) => this.teams.rename(team, name),
    };
    void this.dialogs.open(NameDialog, naming);
  }

  protected addPerson(team: TeamDetails) {
    void this.messages.attempt(async () => {
      const outsiders = await this.teams.outsiders(team);
      const { fields, teams } = this.text();
      const addition: Addition = {
        title: teams.addPerson,
        label: fields.person,
        action: teams.add,
        none: teams.everyone,
        choices: outsiders.map(({ id, fullName }) => ({ value: id, text: fullName })),
        run: (person) => this.teams.addPerson(team, person),
      };
      void this.dialogs.open(Add, addition);
    });
  }

  protected removePerson(team: TeamDetails, person: string) {
    void this.messages.attempt(() => this.teams.removePerson(team, person));
  }

  protected async remove(team: TeamDetails) {
    const { deleteName, teams } = this.text();
    const question: Question = {
      title: deleteName(team.name),
      details: teams.deleteText,
      action: teams.delete,
      run: () => this.teams.remove(team),
    };
    if (await this.dialogs.open(Confirm, question)) await this.open();
  }

  private open(team?: string) {
    return this.router.navigate(this.workspaces.link('teams'), { queryParams: { team } });
  }
}
