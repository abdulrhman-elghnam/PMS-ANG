import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Language } from '@core/language/language.service';
import type { Category } from '../models/card.model';
import { Slots } from './slots.component';
import { Stage } from './stage.component';

@Component({
  selector: 'app-column-head',
  imports: [Slots, Stage],
  host: { class: 'flex flex-col gap-2' },
  template: `
    <div class="flex h-6 items-center gap-2" [class.max-md:h-5]="compact()">
      <app-stage [category]="category()" [class.max-md:hidden]="compact()" />
      <h2 class="one-line font-medium" [class.max-md:sr-only]="compact()">
        <bdi>{{ name() }}</bdi>
      </h2>
      <span class="shrink-0" [class]="over() > 0 ? 'text-red-ink' : 'text-ink-2'">
        {{ count() }}
        @if (limit(); as limit) {
          {{ text().board.of(limit) }}
        }
      </span>
      @if (over() > 0) {
        <span class="ms-auto truncate text-xs font-medium text-red-ink">
          {{ text().board.over(over()) }}
        </span>
      }
    </div>
    <app-slots [count]="count()" [limit]="limit()" />
  `,
})
export class ColumnHead {
  protected readonly text = inject(Language).text;

  readonly name = input.required<string>();
  readonly category = input.required<Category>();
  readonly count = input.required<number>();
  readonly limit = input.required<number | null>();
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly over = computed(() => this.count() - (this.limit() ?? Infinity));
}
