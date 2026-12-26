import { Component, computed, inject, input } from '@angular/core';
import { LucideCalendar, LucideCheck } from '@lucide/angular';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';

const LOOKS = {
  normal: 'text-ink-2',
  soon: 'font-medium text-amber-ink',
  late: 'font-medium text-red-ink',
  done: 'text-ink-3',
};

@Component({
  selector: 'app-due',
  imports: [LucideCalendar, LucideCheck],
  host: {
    class: 'inline-flex items-center gap-1 text-xs whitespace-nowrap empty:hidden',
    '[class]': 'look()',
  },
  template: `
    @if (day(); as date) {
      @if (urgency() === 'done') {
        <svg lucideCheck size="14"></svg>
        <span class="sr-only">{{ text().done }}</span>
      } @else {
        <svg lucideCalendar size="14"></svg>
      }
      @if (urgency() === 'late') {
        <span class="sr-only">{{ text().myTasks.late }}</span>
      }
      {{ date }}
    }
  `,
})
export class Due {
  private readonly dates = inject(Dates);
  protected readonly text = inject(Language).text;

  readonly task = input.required<{ dueDate: string | null; completedAt: string | null }>();

  protected readonly urgency = computed(() => this.dates.urgency(this.task()));
  protected readonly look = computed(() => LOOKS[this.urgency()]);
  protected readonly day = computed(() => {
    const { completedAt, dueDate } = this.task();
    if (completedAt) return this.dates.short(completedAt);
    return dueDate && this.dates.day(dueDate);
  });
}
