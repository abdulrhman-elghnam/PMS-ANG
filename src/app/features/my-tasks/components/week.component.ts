import { Component, computed, inject, input } from '@angular/core';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import type { Card } from '@shared/models/card.model';

export const DAYS = 7;
const MOST_BARS = 12;

@Component({
  selector: 'app-week',
  host: { class: 'block' },
  template: `
    <ul class="grid auto-cols-fr grid-flow-col gap-2" [attr.aria-label]="text().myTasks.days">
      @for (day of days(); track day.id) {
        <li
          class="flex h-18 min-w-0 flex-col justify-between rounded-lg border px-3 py-2.5"
          [class]="day.look"
        >
          <p class="flex flex-wrap items-baseline justify-between gap-x-1.5">
            <span class="font-medium">{{ day.name }}</span>
            <span class="text-xs" [class.text-ink-2]="day.id !== 'late'">{{ day.note }}</span>
          </p>
          <p class="flex h-2 items-center gap-1">
            @if (day.id !== 'late') {
              <span class="sr-only">{{ text().tasks(day.count) }}</span>
            }
            @for (bar of day.bars; track $index) {
              <span class="h-1 max-w-6 min-w-0 flex-1 rounded-full" [class]="bar"></span>
            }
          </p>
        </li>
      }
    </ul>
  `,
})
export class Week {
  private readonly dates = inject(Dates);
  protected readonly text = inject(Language).text;

  readonly tasks = input.required<readonly Card[]>();

  protected readonly days = computed(() => {
    const text = this.text();
    const days = Array.from({ length: DAYS }, (_, away) => {
      const day = this.dates.after(away);
      const count = this.tasks().filter(({ dueDate }) => dueDate === day).length;
      return {
        id: day,
        name: away ? this.dates.weekday(day) : text.today,
        note: this.dates.short(day),
        count,
        look: away ? 'border-line bg-panel' : 'border-brand bg-panel inset-ring inset-ring-brand',
        bars: barsFor(count, away < 2 ? 'bg-amber' : 'bg-brand'),
      };
    });
    const count = this.tasks().filter(({ dueDate }) => dueDate && dueDate < days[0].id).length;
    if (!count) return days;
    const late = {
      id: 'late',
      name: text.myTasks.late,
      note: text.tasks(count),
      count,
      look: 'border-red-soft bg-red-soft text-red-ink',
      bars: barsFor(count, 'bg-red'),
    };
    return [late, ...days];
  });
}

function barsFor(count: number, color: string): string[] {
  return Array.from({ length: Math.min(count, MOST_BARS) }, () => color);
}
