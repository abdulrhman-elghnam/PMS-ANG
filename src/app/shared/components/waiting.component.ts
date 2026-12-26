import { Component, computed, inject, input } from '@angular/core';
import { problemOf } from '@core/http/problem.util';
import { Language } from '@core/language/language.service';
import { Notice } from './notice.component';

export interface Loadable {
  error: () => unknown;
  reload: () => unknown;
}

@Component({
  selector: 'app-waiting',
  imports: [Notice],
  host: { class: 'block' },
  template: `
    @if (problem(); as problem) {
      <app-notice
        role="alert"
        class="max-w-120"
        [message]="problem.message"
        [action]="problem.status === 404 ? undefined : text().tryAgain"
        (act)="tryAgain()"
      />
    } @else {
      <p class="animate-late text-ink-2" role="status">{{ text().loading }}</p>
    }
  `,
})
export class Waiting {
  protected readonly text = inject(Language).text;

  readonly for = input.required<Loadable | readonly Loadable[]>();

  private readonly failed = computed(() => [this.for()].flat().filter(({ error }) => error()));
  protected readonly problem = computed(() => {
    const failed = this.failed().at(0);
    return failed && problemOf(failed.error(), this.text());
  });

  protected tryAgain() {
    for (const loadable of this.failed()) loadable.reload();
  }
}
