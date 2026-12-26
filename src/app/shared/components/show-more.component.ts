import { Component, inject, input } from '@angular/core';
import type { Pages } from '@core/http/load.util';
import { Language } from '@core/language/language.service';

@Component({
  selector: 'app-show-more',
  host: { class: 'flex justify-center empty:hidden' },
  template: `
    @if (pages().hasMore()) {
      <button
        type="button"
        class="btn btn-secondary"
        [disabled]="pages().loadingMore()"
        (click)="pages().showMore()"
      >
        {{ pages().loadingMore() ? text().loading : text().showMore }}
      </button>
    }
  `,
})
export class ShowMore {
  protected readonly text = inject(Language).text;

  readonly pages = input.required<Pages<unknown>>();
}
