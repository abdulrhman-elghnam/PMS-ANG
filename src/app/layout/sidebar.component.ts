import { CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { type IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideBell,
  LucideChevronsUpDown,
  LucideDynamicIcon,
  LucideHistory,
  LucideKanban,
  LucideKeyRound,
  LucideListChecks,
  LucidePlus,
  LucideSettings,
  LucideUsers,
  LucideUsersRound,
} from '@lucide/angular';
import { Session } from '@core/auth/session.service';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { UnreadCount } from '@features/notifications';
import { NewProject } from '@features/projects';
import { Avatar } from '@shared/components/avatar.component';
import { Waiting } from '@shared/components/waiting.component';
import { AccountMenu } from './account-menu.component';
import { WorkspaceMenu } from './workspace-menu.component';
import { WorkspaceName } from './workspace-name.component';

const SAME_PAGE: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
};

@Component({
  selector: 'app-sidebar',
  imports: [
    AccountMenu,
    Avatar,
    CdkMenuTrigger,
    LucideBell,
    LucideChevronsUpDown,
    LucideDynamicIcon,
    LucideKanban,
    LucideListChecks,
    LucidePlus,
    RouterLink,
    RouterLinkActive,
    UnreadCount,
    Waiting,
    WorkspaceMenu,
    WorkspaceName,
  ],
  host: { class: 'block bg-pine' },
  template: `
    <nav
      class="relative flex h-full flex-col gap-5 overflow-y-auto p-3 text-on-pine"
      [attr.aria-label]="short() ? text().nav.more : text().nav.main"
    >
      <button
        type="button"
        class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-start outline-on-pine hover:bg-pine-2/60"
        [cdkMenuTriggerFor]="workspaceMenu"
      >
        @if (workspaces.current(); as workspace) {
          <app-workspace-name [workspace]="workspace" light />
        }
        <svg lucideChevronsUpDown size="16" class="shrink-0 text-on-pine-2"></svg>
      </button>

      @if (!short()) {
        <ul class="flex flex-col gap-0.5">
          <li>
            <a
              class="nav-item"
              routerLink="/"
              routerLinkActive
              ariaCurrentWhenActive="page"
              [routerLinkActiveOptions]="samePage"
            >
              <svg lucideListChecks size="20"></svg>
              <span class="truncate">{{ text().nav.myTasks }}</span>
            </a>
          </li>
          <li>
            <a
              class="nav-item"
              routerLink="/notifications"
              routerLinkActive
              ariaCurrentWhenActive="page"
            >
              <svg lucideBell size="20"></svg>
              <span class="min-w-0 flex-1 truncate">{{ text().nav.notifications }}</span>
              <app-unread-count />
            </a>
          </li>
        </ul>

        <div class="flex flex-col gap-0.5">
          <div class="flex h-7 items-center text-xs font-medium text-on-pine-2">
            <a
              class="flex-1 rounded-sm px-2.5 outline-on-pine hover:text-on-pine"
              [routerLink]="workspaces.link('projects')"
            >
              {{ text().nav.projects }}
            </a>
            @if (workspaces.can('project.create')) {
              <button
                type="button"
                class="me-1 grid size-7 place-items-center rounded-lg outline-on-pine hover:bg-pine-2/60 hover:text-on-pine"
                [attr.aria-label]="text().projects.new"
                [title]="text().projects.new"
                (click)="createProject()"
              >
                <svg lucidePlus size="16"></svg>
              </button>
            }
          </div>
          <ul class="flex flex-col gap-0.5">
            @for (project of workspaces.openProjects(); track project.id) {
              <li>
                <a
                  class="nav-item"
                  routerLinkActive
                  ariaCurrentWhenActive="page"
                  [routerLink]="workspaces.link(project.key)"
                >
                  <svg lucideKanban size="20"></svg>
                  <bdi class="truncate">{{ project.name }}</bdi>
                </a>
              </li>
            }
          </ul>
        </div>
      }

      <div class="flex flex-col gap-0.5">
        <p class="flex h-7 items-center px-2.5 text-xs font-medium text-on-pine-2">
          {{ text().nav.workspace }}
        </p>
        <ul class="flex flex-col gap-0.5">
          @for (page of pages(); track page.path) {
            <li>
              <a
                class="nav-item"
                routerLinkActive
                ariaCurrentWhenActive="page"
                [routerLink]="workspaces.link(page.path)"
              >
                <svg [lucideIcon]="page.icon" size="20"></svg>
                <span class="truncate">{{ page.name }}</span>
              </a>
            </li>
          }
        </ul>
      </div>

      @if (workspaces.details.error() || workspaces.projects.error()) {
        <app-waiting [for]="[workspaces.details, workspaces.projects]" />
      }

      @if (session.me(); as me) {
        <button
          type="button"
          class="mt-auto flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-start outline-on-pine hover:bg-pine-2/60"
          [cdkMenuTriggerFor]="accountMenu"
        >
          <app-avatar size="m" [person]="me" />
          <span class="one-line flex-1">
            <bdi>{{ me.fullName }}</bdi>
          </span>
          <svg lucideChevronsUpDown size="16" class="shrink-0 text-on-pine-2"></svg>
        </button>
      }
    </nav>

    <ng-template #workspaceMenu><app-workspace-menu /></ng-template>
    <ng-template #accountMenu><app-account-menu /></ng-template>
  `,
})
export class Sidebar {
  private readonly dialogs = inject(Dialogs);
  protected readonly text = inject(Language).text;
  protected readonly session = inject(Session);
  protected readonly workspaces = inject(Workspaces);
  protected readonly samePage = SAME_PAGE;

  readonly short = input(false, { transform: booleanAttribute });

  protected readonly pages = computed(() => {
    const { nav } = this.text();
    const forEveryone = [
      { path: 'people', name: nav.people, icon: LucideUsers },
      { path: 'teams', name: nav.teams, icon: LucideUsersRound },
    ];
    if (!this.workspaces.can('workspace.manage')) return forEveryone;
    return [
      ...forEveryone,
      { path: 'roles', name: nav.roles, icon: LucideKeyRound },
      { path: 'activity', name: nav.activity, icon: LucideHistory },
      { path: 'settings', name: nav.settings, icon: LucideSettings },
    ];
  });

  protected createProject() {
    void this.dialogs.open(NewProject);
  }
}
