import { booleanAttribute, Component, computed, inject, input } from '@angular/core';
import { Language } from '@core/language/language.service';
import { PRIORITIES, type Priority } from '../models/card.model';

const BARS = ['M1.75 9.5h3v4.5h-3z', 'M6.5 6h3v8h-3z', 'M11.25 2.5h3v11.5h-3z'];

@Component({
  selector: 'app-priority-mark',
  host: {
    class: 'inline-flex shrink-0',
    '[attr.role]': 'named() ? "img" : null',
    '[attr.aria-label]': 'named() ? label() : null',
    '[attr.title]': 'named() ? label() : null',
    '[attr.aria-hidden]': 'named() ? null : true',
  },
  template: `
    <svg viewBox="0 0 16 16" class="size-4">
      @if (level() === 'urgent') {
        <path
          class="fill-red"
          d="M4 1h8a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3z"
        />
        <path
          class="fill-none stroke-panel"
          stroke-width="2"
          stroke-linecap="round"
          d="M8 4.5v4M8 11.4v.1"
        />
      } @else {
        @for (bar of bars(); track $index) {
          <path [attr.d]="bar.shape" [class]="bar.on ? 'fill-ink-2' : 'fill-line'" />
        }
      }
    </svg>
  `,
})
export class PriorityMark {
  private readonly language = inject(Language);

  readonly level = input.required<Priority>();
  readonly named = input(false, { transform: booleanAttribute });

  protected readonly label = computed(() => this.language.text().priorities[this.level()]);
  protected readonly bars = computed(() =>
    BARS.map((shape, index) => ({ shape, on: index < PRIORITIES.indexOf(this.level()) })),
  );
}
