import { Component, computed, debounced, inject, linkedSignal } from '@angular/core';
import { Language } from '../language/language';
import { ShowMore } from '../parts/show-more';
import { type TaskItem, TaskList } from '../parts/task-list';
import { Waiting } from '../parts/waiting';
import { loadPages } from '../server/load';
import type { Card } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { matches } from './cards';
import { CurrentProject } from './current-project';
import { Tasks } from './tasks';

const TYPING_TIME = 300;

@Component({
  selector: 'app-project-list',
  imports: [ShowMore, TaskList, Waiting],
  template: `
    <div class="page max-md:gap-4">
      @if (items(); as items) {
        @if (items.length) {
          <app-task-list [items]="items">
            <div
              class="flex h-9 items-center gap-3 border-b border-line bg-sunken px-4 text-xs font-medium text-ink-2"
              aria-hidden="true"
            >
              <span class="w-4 shrink-0"></span>
              <span class="w-19 shrink-0">{{ text().list.key }}</span>
              <span class="min-w-0 flex-1">{{ text().fields.title }}</span>
              <span class="w-47.5 shrink-0">{{ text().fields.column }}</span>
              <span class="w-14 shrink-0">{{ text().list.people }}</span>
              <span class="w-21 shrink-0 text-end">{{ text().list.due }}</span>
            </div>
          </app-task-list>
          <app-show-more [pages]="pages" />
        } @else {
          <p class="text-ink-2">{{ text().list.empty }}</p>
        }
      } @else {
        <app-waiting [for]="[pages.first, tasks.board]" />
      }
    </div>
  `,
})
export default class ListPage {
  private readonly current = inject(CurrentProject);
  private readonly workspaces = inject(Workspaces);
  protected readonly tasks = inject(Tasks);
  protected readonly text = inject(Language).text;

  private readonly typed = debounced(() => this.current.filter().search.trim(), TYPING_TIME);
  private readonly query = computed(() => {
    const search = this.typed.hasValue() ? this.typed.value() : '';
    const { assigneeId, columnId, priority } = this.current.filter();
    return Object.fromEntries(
      Object.entries({ search, assigneeId, columnId, priority }).filter(([, value]) => value),
    );
  });
  protected readonly pages = loadPages<Card>(() => {
    const path = this.current.path('/tasks');
    return path ? { path, query: this.query() } : undefined;
  });

  private readonly found = linkedSignal<Card[] | undefined, Card[] | undefined>({
    source: () => (this.pages.first.hasValue() ? this.pages.items() : undefined),
    computation: (items, before) =>
      this.pages.first.error() ? undefined : (items ?? before?.value),
  });

  protected readonly items = computed<TaskItem[] | undefined>(() => {
    const found = this.found();
    if (!found || !this.tasks.board.hasValue()) return undefined;
    const known = new Map(this.tasks.cards().map((card) => [card.id, card]));
    const newest = found[0]?.number ?? 0;
    const added = [...known.values()]
      .filter((card) => card.number > newest && matches(card, this.current.filter()))
      .sort((one, other) => other.number - one.number);
    return [...added, ...found.flatMap(({ id }) => known.get(id) ?? [])].map((task) =>
      this.itemOf(task),
    );
  });

  private itemOf(task: Card): TaskItem {
    const column = this.tasks.columns().find(({ id }) => id === task.columnId);
    const { workspaceId = '' } = this.current.project() ?? {};
    return {
      task,
      link: this.workspaces.task(workspaceId, task.key),
      place: column?.name ?? '',
      stage: column?.category,
    };
  }
}
