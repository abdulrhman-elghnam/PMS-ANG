import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { PageTop } from '@shared/components/page-top.component';
import { ShowMore } from '@shared/components/show-more.component';
import { type TaskItem, TaskList } from '@shared/components/task-list.component';
import { Waiting } from '@shared/components/waiting.component';
import { DAYS, Week } from '../components/week.component';
import { loadMyTasks } from '../data-access/my-tasks.util';
import type { AssignedTask } from '../models/assigned-task.model';

@Component({
  selector: 'app-my-tasks',
  imports: [PageTop, RouterLink, ShowMore, TaskList, Waiting, Week],
  template: `
    <app-page-top tabs [heading]="text().nav.myTasks">
      <nav class="flex gap-5 px-4 md:gap-6 md:px-6" [attr.aria-label]="text().nav.myTasks">
        <a class="tab" routerLink="/" [attr.aria-current]="completed() ? null : 'page'">
          {{ text().myTasks.open }}
        </a>
        <a
          class="tab"
          routerLink="/"
          [queryParams]="{ completed: true }"
          [attr.aria-current]="completed() ? 'page' : null"
        >
          {{ text().myTasks.completed }}
        </a>
      </nav>
    </app-page-top>
    <div class="page max-md:gap-4">
      @if (pages.first.hasValue()) {
        @if (pages.items().length) {
          @if (!completed()) {
            <app-week class="max-lg:hidden" [tasks]="pages.items()" />
          }
          @for (group of groups(); track group.heading) {
            <section>
              @if (group.heading; as heading) {
                <h2 class="mb-2 font-medium md:mb-2.5 md:text-base md:leading-8 md:font-semibold">
                  {{ heading }}
                </h2>
              }
              <app-task-list [items]="group.items" />
            </section>
          }
          <app-show-more [pages]="pages" />
        } @else {
          <p class="text-ink-2">
            {{ completed() ? text().myTasks.emptyCompleted : text().myTasks.empty }}
          </p>
        }
      } @else {
        <app-waiting [for]="pages.first" />
      }
    </div>
  `,
})
export default class MyTasksPage {
  private readonly dates = inject(Dates);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  readonly completed = input<string>();

  protected readonly pages = loadMyTasks(() => !!this.completed());

  protected readonly groups = computed(() => {
    const items = this.pages.items().map((task) => this.itemOf(task));
    if (this.completed()) return [{ heading: '', items }];

    const { late, later, noDate, week } = this.text().myTasks;
    return [late, this.text().today, week, later, noDate]
      .map((heading, group) => ({
        heading,
        items: items.filter(({ task }) => this.groupOf(task.dueDate) === group),
      }))
      .filter((group) => group.items.length);
  });

  constructor() {
    effect(() => {
      const last = this.pages.items().at(-1)?.dueDate;
      const weekGoesOn = !this.completed() && !!last && this.dates.daysUntil(last) < DAYS;
      if (weekGoesOn && this.pages.hasMore()) void this.pages.showMore();
    });
  }

  private itemOf(task: AssignedTask): TaskItem {
    const { key, project, workspace } = task;
    const isHere = workspace.id === this.workspaces.current()?.id;
    return {
      task: { ...task, assignees: [] },
      link: this.workspaces.task(workspace.id, key),
      place: isHere ? project.name : this.text().myTasks.place(project.name, workspace.name),
    };
  }

  private groupOf(dueDate: string | null): number {
    if (!dueDate) return 4;
    const away = this.dates.daysUntil(dueDate);
    if (away < 1) return away < 0 ? 0 : 1;
    return away < DAYS ? 2 : 3;
  }
}
