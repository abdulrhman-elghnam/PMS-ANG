import { Component, computed, inject, input } from '@angular/core';
import { Language } from '../language/language';
import { problemOf } from '../server/problem';
import { Notice } from './notice';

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
        (act)="for().reload()"
      />
    } @else {
      <p class="animate-late text-ink-2" role="status">{{ text().loading }}</p>
    }
  `,
})
export class Waiting {
  protected readonly text = inject(Language).text;

  readonly for = input.required<Loadable>();

  protected readonly problem = computed(() => {
    const error = this.for().error();
    return error ? problemOf(error, this.text()) : undefined;
  });
}
