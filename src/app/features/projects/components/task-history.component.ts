import { Component, computed, effect, inject, untracked } from '@angular/core';
import { EventRow, Events, loadEntries } from '@features/activity';
import { ShowMore } from '@shared/components/show-more.component';
import { Waiting } from '@shared/components/waiting.component';
import { OpenTask } from '../data-access/open-task.service';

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

  protected readonly pages = loadEntries(() => `/tasks/${this.open.id}`);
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
