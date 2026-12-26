import { Component, computed, inject } from '@angular/core';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { ShowMore } from '@shared/components/show-more.component';
import { type TaskItem, TaskList } from '@shared/components/task-list.component';
import { Waiting } from '@shared/components/waiting.component';
import type { Card } from '@shared/models/card.model';
import { CurrentProject } from '../data-access/current-project.service';
import { FoundTasks } from '../data-access/found-tasks.service';
import { Tasks } from '../data-access/tasks.service';

@Component({
  selector: 'app-project-list',
  imports: [ShowMore, TaskList, Waiting],
  providers: [FoundTasks],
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
          <app-show-more [pages]="found.pages" />
        } @else {
          <p class="text-ink-2">{{ text().list.empty }}</p>
        }
      } @else {
        <app-waiting [for]="[found.pages.first, tasks.board]" />
      }
    </div>
  `,
})
export default class ListPage {
  private readonly current = inject(CurrentProject);
  private readonly workspaces = inject(Workspaces);
  protected readonly found = inject(FoundTasks);
  protected readonly tasks = inject(Tasks);
  protected readonly text = inject(Language).text;

  protected readonly items = computed(() => this.found.cards()?.map((card) => this.itemOf(card)));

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
