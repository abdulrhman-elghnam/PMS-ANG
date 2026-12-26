import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LucideBell,
  LucideDynamicIcon,
  LucideKanban,
  LucideListChecks,
  LucideMenu,
} from '@lucide/angular';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { UnreadCount } from '@features/notifications';

const BEHIND_MORE = ['people', 'teams', 'roles', 'activity', 'settings'];

@Component({
  selector: 'app-phone-bar',
  imports: [LucideDynamicIcon, RouterLink, UnreadCount],
  template: `
    <nav
      class="flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]"
      [attr.aria-label]="text().nav.main"
    >
      @for (tab of tabs(); track tab.id) {
        <a
          class="relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs -outline-offset-2"
          [class]="tab.id === current() ? 'font-medium text-brand' : 'text-ink-2'"
          [routerLink]="tab.link"
          [attr.aria-current]="tab.id === current() ? 'page' : null"
        >
          <svg [lucideIcon]="tab.icon" size="20"></svg>
          <span class="max-w-full truncate px-1">{{ tab.name }}</span>
          @if (tab.id === 'notifications') {
            <app-unread-count class="absolute start-1/2 top-1 ms-1" />
          }
        </a>
      }
    </nav>
  `,
})
export class PhoneBar {
  private readonly router = inject(Router);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  protected readonly tabs = computed(() => {
    const { nav } = this.text();
    return [
      { id: 'tasks', name: nav.myTasks, icon: LucideListChecks, link: ['/'] },
      {
        id: 'projects',
        name: nav.projects,
        icon: LucideKanban,
        link: this.workspaces.link('projects'),
      },
      {
        id: 'notifications',
        name: nav.notifications,
        icon: LucideBell,
        link: ['/notifications'],
      },
      { id: 'more', name: nav.more, icon: LucideMenu, link: ['/more'] },
    ];
  });

  protected readonly current = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl;
    const [first, , page] = url?.root.children['primary']?.segments.map(({ path }) => path) ?? [];
    if (!first) return 'tasks';
    if (first === 'w') return BEHIND_MORE.includes(page) ? 'more' : 'projects';
    return first === 'notifications' ? first : 'more';
  });
}
