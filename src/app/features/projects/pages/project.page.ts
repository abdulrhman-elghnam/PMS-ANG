import type { DialogRef } from '@angular/cdk/dialog';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import {
  Component,
  DestroyRef,
  Injector,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink, RouterOutlet, type UrlTree } from '@angular/router';
import { LucideDownload, LucideEllipsis, LucidePlus, LucideSearch } from '@lucide/angular';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import { Screen } from '@core/ui/screen.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import Missing from '@shared/components/missing.component';
import { Notice } from '@shared/components/notice.component';
import { PageTop } from '@shared/components/page-top.component';
import { Waiting } from '@shared/components/waiting.component';
import { Filters } from '../components/filters.component';
import { NewTask } from '../components/new-task.component';
import { TaskPanel } from '../components/task-panel.component';
import { CurrentProject } from '../data-access/current-project.service';
import { LiveChanges } from '../data-access/live-changes.service';
import { Tasks } from '../data-access/tasks.service';
import type { Task } from '../models/task.model';

@Component({
  selector: 'app-project',
  imports: [
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    Filters,
    LucideDownload,
    LucideEllipsis,
    LucidePlus,
    LucideSearch,
    Missing,
    Notice,
    PageTop,
    RouterLink,
    RouterOutlet,
    Waiting,
  ],
  providers: [CurrentProject, Tasks, LiveChanges],
  template: `
    @if (current.project(); as project) {
      <app-page-top
        tabs
        [heading]="isPage() ? (tab()?.name ?? '') : project.name"
        [note]="project.key"
        [part]="part()"
        [under]="isPage() ? project.name : ''"
        [back]="isPage() ? workspaces.link(project.key) : workspaces.link('projects')"
      >
        @if (tab()?.filters) {
          <button
            actions
            type="button"
            class="btn-icon md:hidden"
            [attr.aria-label]="text().project.search"
            [attr.aria-expanded]="searching()"
            (click)="searching.set(!searching())"
          >
            <svg lucideSearch size="20"></svg>
          </button>
        }
        <button
          actions
          type="button"
          class="btn btn-secondary max-md:hidden"
          [disabled]="downloading()"
          (click)="report()"
        >
          <svg lucideDownload size="20"></svg>
          {{ text().project.pdf }}
        </button>
        @if (current.can('task.create')) {
          <button
            actions
            type="button"
            class="btn btn-primary max-md:btn-icon max-md:bg-transparent max-md:p-0 max-md:text-ink-2"
            (click)="create()"
          >
            <svg lucidePlus size="20"></svg>
            <span class="max-md:sr-only">{{ text().project.newTask }}</span>
          </button>
        }
        <button
          actions
          type="button"
          class="btn-icon md:hidden"
          [attr.aria-label]="text().more"
          [cdkMenuTriggerFor]="more"
        >
          <svg lucideEllipsis size="20"></svg>
        </button>
        <div class="flex items-center justify-between gap-x-6 max-xl:flex-wrap md:px-6">
          <nav class="flex gap-6 max-md:hidden" [attr.aria-label]="project.name">
            @for (tab of tabs(); track tab.path) {
              <a
                class="tab"
                [routerLink]="tab.link"
                [attr.aria-current]="tab.path === path() ? 'page' : null"
              >
                {{ tab.name }}
              </a>
            }
          </nav>
          @if (tab()?.filters) {
            <app-filters
              class="max-xl:w-full max-md:px-4 max-xl:pb-3"
              [class.max-md:hidden]="!searching()"
              [withColumn]="path() === 'list'"
            />
          }
        </div>
      </app-page-top>
      @if (project.archivedAt) {
        <app-notice
          kind="archived"
          class="shrink-0 rounded-none! md:px-6"
          [message]="text().project.archived"
          [action]="current.can('project.manage') ? text().project.bringBack : undefined"
          (act)="bringBack()"
        />
      }
      @if (current.details.error() || current.access.error()) {
        <app-waiting class="p-4 md:p-6" [for]="[current.details, current.access]" />
      } @else {
        <router-outlet />
      }
      <ng-template #more>
        <div class="menu my-1.5 w-55" cdkMenu [attr.aria-label]="project.name">
          @for (tab of tabs(); track tab.path) {
            <a
              class="menu-item"
              cdkMenuItem
              [class.font-medium]="tab.path === path()"
              [routerLink]="tab.link"
              [attr.aria-current]="tab.path === path() ? 'page' : null"
            >
              {{ tab.name }}
            </a>
          }
          <button type="button" class="menu-item" cdkMenuItem (cdkMenuItemTriggered)="report()">
            {{ text().project.pdf }}
          </button>
        </div>
      </ng-template>
    } @else if (current.missing()) {
      <app-missing />
    } @else {
      <app-waiting class="p-6" [for]="workspaces.projects" />
    }
  `,
})
export default class ProjectPage {
  private readonly dialogs = inject(Dialogs);
  private readonly injector = inject(Injector);
  private readonly messages = inject(Messages);
  private readonly router = inject(Router);
  private readonly screen = inject(Screen);
  private readonly tasks = inject(Tasks);
  protected readonly current = inject(CurrentProject);
  protected readonly text = inject(Language).text;
  protected readonly workspaces = inject(Workspaces);

  readonly project = input.required<string>();
  readonly task = input<string>();

  protected readonly searching = signal(false);
  protected readonly downloading = signal(false);

  protected readonly path = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl;
    return url?.root.children['primary']?.segments[3]?.path ?? 'board';
  });
  protected readonly tabs = computed(() => {
    const { project } = this.text();
    const { key = '' } = this.current.project() ?? {};
    const tabs = [
      { path: 'board', name: project.board, link: [], filters: true },
      { path: 'list', name: project.list, link: ['list'], filters: true },
      { path: 'activity', name: project.activity, link: ['activity'], filters: false },
      { path: 'access', name: project.access, link: ['access'], filters: false },
      { path: 'settings', name: project.settings, link: ['settings'], filters: false },
    ];
    return tabs
      .filter(({ path }) => path !== 'settings' || this.current.can('project.manage'))
      .map((tab) => ({ ...tab, link: this.workspaces.link(key, ...tab.link) }));
  });
  protected readonly tab = computed(() => this.tabs().find(({ path }) => path === this.path()));
  protected readonly isPage = computed(
    () => this.screen.phone() && !!this.tab() && this.path() !== 'board',
  );
  private readonly card = computed(() =>
    this.task() ? this.tasks.cards().find(({ number }) => number === Number(this.task())) : null,
  );
  private readonly openId = computed(() => this.card()?.id);
  private sheet: DialogRef | undefined;
  private lookedFor = '';
  protected readonly part = computed(() => {
    const card = this.card();
    if (card) return `${card.key} ${card.title}`;
    return this.path() === 'board' || this.isPage() ? '' : (this.tab()?.name ?? '');
  });

  constructor() {
    inject(LiveChanges);
    effect(() => this.current.key.set(this.project()));
    effect(() => {
      const { key } = this.current.project() ?? {};
      const before = this.current.key();
      if (!key || key === before || before !== this.project()) return;
      const address = this.router.url.replace(`/${before}`, `/${key}`);
      void this.router.navigateByUrl(address, { replaceUrl: true });
    });
    effect(() => {
      const id = this.openId();
      untracked(() => this.show(id));
    });
    effect(() => {
      const { board } = this.tasks;
      const task = this.task();
      if (!task || this.openId() || !board.hasValue() || board.isLoading()) return;
      untracked(() => this.lookFor(task));
    });
    inject(DestroyRef).onDestroy(() => this.show(undefined));
  }

  protected async create() {
    const task = await this.dialogs.open<Task>(NewTask, this.tasks, '35rem');
    if (!task) return;
    const address = this.addressOf(task.number);
    this.messages.note(this.text().newTask.created(task.key), {
      label: this.text().open,
      run: () => void this.router.navigateByUrl(address),
    });
  }

  protected async report() {
    this.downloading.set(true);
    await this.messages.attempt(() => this.current.downloadReport());
    this.downloading.set(false);
  }

  protected bringBack() {
    void this.messages.attempt(() => this.current.change({ archived: false }));
  }

  private show(id: string | undefined) {
    const before = this.sheet;
    this.sheet = undefined;
    before?.close();
    if (!id) return;
    const sheet = this.dialogs.sheet(TaskPanel, id, this.card()?.key ?? '', this.injector);
    this.sheet = sheet;
    sheet.closed.subscribe(() => {
      if (this.sheet === sheet) this.closeTask();
    });
  }

  private lookFor(task: string) {
    const isMine = this.tasks.lastRemoved === Number(task);
    if (!isMine && this.lookedFor !== task) {
      this.lookedFor = task;
      this.tasks.refresh();
    } else {
      if (!isMine) this.messages.problem(this.text().task.gone);
      this.closeTask();
    }
  }

  private closeTask() {
    this.sheet = undefined;
    void this.router.navigateByUrl(this.addressOf(), { replaceUrl: true });
  }

  private addressOf(task?: number): UrlTree {
    const address = this.router.parseUrl(this.router.url);
    address.queryParams = task ? { task } : {};
    return address;
  }
}
