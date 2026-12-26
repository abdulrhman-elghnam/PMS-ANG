import { Component, computed, inject, input } from '@angular/core';
import type { Person } from '@core/http/api.model';
import { Language } from '@core/language/language.service';
import type { Card } from '../models/card.model';
import { firstName, personColor } from '../utils/people.util';
import { Avatar } from './avatar.component';
import { Due } from './due.component';
import { PriorityMark } from './priority-mark.component';

const MOST_PEOPLE = 3;

@Component({
  selector: 'app-task-card',
  imports: [Avatar, Due, PriorityMark],
  host: {
    class: 'flex flex-col gap-1.5 rounded-lg bg-panel text-start',
    '[class]': 'mover() ? "border-2 border-(--person) p-[11px]" : "border border-line p-3"',
    '[style.--person]': 'color()',
  },
  template: `
    <span class="flex h-4 items-center gap-2 text-xs font-medium">
      <span class="text-ink-3">{{ task().key }}</span>
      @if (mover(); as person) {
        <span class="truncate rounded-sm bg-(--person) px-1.5 py-0.5 text-on-brand">
          {{ text().board.movedBy(nameOf(person)) }}
        </span>
      }
      @if (task().priority !== 'none') {
        <app-priority-mark class="ms-auto" named [level]="task().priority" />
      }
    </span>
    <bdi class="wrap-anywhere">{{ task().title }}</bdi>
    @if (hasFooter()) {
      <span class="flex min-h-6.5 items-end gap-2 pt-0.5">
        <app-due class="h-6" [task]="task()" />
        <span class="ms-auto flex gap-1">
          @for (person of people(); track person.id) {
            <app-avatar named [person]="person" />
          }
          @if (others(); as count) {
            <span class="self-center text-xs text-ink-2">+{{ count }}</span>
          }
        </span>
      </span>
    }
  `,
})
export class TaskCard {
  protected readonly text = inject(Language).text;
  protected readonly nameOf = firstName;

  readonly task = input.required<Card>();
  readonly mover = input<Person | null>(null);

  protected readonly people = computed(() => this.task().assignees.slice(0, MOST_PEOPLE));
  protected readonly others = computed(() => this.task().assignees.length - this.people().length);
  protected readonly color = computed(() => {
    const person = this.mover();
    return person && personColor(person.id);
  });
  protected readonly hasFooter = computed(() => {
    const { assignees, completedAt, dueDate } = this.task();
    return assignees.length > 0 || !!completedAt || !!dueDate;
  });
}
