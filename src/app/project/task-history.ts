import { Component, computed, effect, inject, untracked } from '@angular/core';
import { Events } from '../language/events';
import { EventRow } from '../parts/event-row';
import { ShowMore } from '../parts/show-more';
import { Waiting } from '../parts/waiting';
import { loadPages } from '../server/load';
import type { Entry } from '../server/types';
import { OpenTask } from './open-task';

@Component({
  selector: 'app-task-history',
  imports: [EventRow, ShowMore, Waiting],
  template: `
    @if (pages.first.hasValue()) {
      <ul class="-mx-4">
        @for (row of rows(); track row.entry.id) {
          <li><app-event-row dated [entry]="row.entry" [sentence]="row.sentence" /></li>
        }
      </ul>
      <app-show-more [pages]="pages" />
    } @else {
      <app-waiting [for]="pages.first" />
    }
  `,
})
export class TaskHistory {
  private readonly events = inject(Events);
  private readonly open = inject(OpenTask);

  protected readonly pages = loadPages<Entry>(() => ({ path: `/tasks/${this.open.id}/activity` }));
  protected readonly rows = computed(() =>
    this.pages.items().map((entry) => ({ entry, sentence: this.events.described(entry) })),
  );

  constructor() {
    effect(() => {
      this.open.card();
      untracked(() => this.pages.first.reload());
    });
  }
}
