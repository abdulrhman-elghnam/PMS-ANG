import { Component, input } from '@angular/core';
import type { Category } from '../models/card.model';

@Component({
  selector: 'app-stage',
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 16 16"
      class="size-4 fill-none"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @switch (category()) {
        @case ('done') {
          <path class="fill-green" d="M1 8a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" />
          <path class="stroke-panel" d="M5 8.3l2.1 2.1l4 -4.4" />
        }
        @case ('in_progress') {
          <path class="stroke-ink-2" d="M2 8a6 6 0 1 0 12 0a6 6 0 1 0 -12 0" />
          <path class="fill-ink-2" d="M8 4.75a3.25 3.25 0 0 1 0 6.5z" />
        }
        @default {
          <path class="stroke-ink-3" d="M2 8a6 6 0 1 0 12 0a6 6 0 1 0 -12 0" />
        }
      }
    </svg>
  `,
})
export class Stage {
  readonly category = input.required<Category>();
}
