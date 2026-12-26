import { Component, computed, inject, input } from '@angular/core';
import { LucideGlobe, LucideKanban } from '@lucide/angular';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { ColumnHead } from '@shared/components/column-head.component';
import { TaskCard } from '@shared/components/task-card.component';
import { pageTitle } from '@shared/utils/page-title.util';
import { sampleBoard } from '../utils/sample-board.util';

@Component({
  selector: 'app-gate',
  imports: [ColumnHead, LucideGlobe, LucideKanban, TaskCard],
  host: { class: 'flex min-h-dvh bg-panel' },
  template: `
    <main
      class="flex w-full shrink-0 flex-col justify-between gap-10 px-6 pt-16 pb-10 sm:mx-auto sm:max-w-110 lg:mx-0 lg:max-w-140 lg:px-20 lg:pt-10"
    >
      <p class="flex items-center gap-2.5 text-base font-semibold">
        <span class="flex size-8 items-center justify-center rounded-lg bg-brand text-on-brand">
          <svg lucideKanban size="18"></svg>
        </span>
        {{ text().app }}
      </p>
      <div class="flex flex-col gap-5">
        <h1 class="text-3xl font-semibold tracking-[-0.01em] outline-none" tabindex="-1">
          {{ heading() }}
        </h1>
        <ng-content />
      </div>
      <button
        type="button"
        class="flex items-center gap-2 self-start rounded-sm text-ink-2 underline underline-offset-2"
        [lang]="language.code() === 'ar' ? 'en' : 'ar'"
        (click)="language.switch()"
      >
        <svg lucideGlobe size="16"></svg>
        {{ text().otherLanguage }}
      </button>
    </main>
    <div
      class="relative hidden min-w-0 flex-1 overflow-hidden bg-pine ps-22 pt-22 lg:block"
      aria-hidden="true"
      inert
    >
      <div class="flex h-full w-232 items-start gap-5 rounded-ss-2xl bg-board p-6">
        @for (lane of lanes(); track lane.name) {
          <div class="flex min-w-0 flex-1 flex-col gap-3">
            <app-column-head
              [name]="lane.name"
              [category]="lane.category"
              [count]="lane.count"
              [limit]="lane.limit"
            />
            <div class="flex flex-col gap-2">
              @for (card of lane.cards; track card.id) {
                <app-task-card
                  [task]="card"
                  [mover]="card.id === lane.moved ? lanes()[0].cards[0].assignees[0] : null"
                />
              }
              @if (lane.limit && lane.limit > lane.count) {
                <p
                  class="flex h-14 items-center justify-center rounded-lg border border-dashed border-edge text-ink-2"
                >
                  {{ text().board.room(lane.limit - lane.count) }}
                </p>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class Gate {
  protected readonly language = inject(Language);
  protected readonly text = this.language.text;
  private readonly dates = inject(Dates);

  readonly heading = input.required<string>();

  protected readonly lanes = computed(() =>
    sampleBoard(this.language.code(), (days) => this.dates.after(days)),
  );

  constructor() {
    pageTitle(() => [this.heading()]);
  }
}
