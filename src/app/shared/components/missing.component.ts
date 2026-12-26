import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Language } from '@core/language/language.service';
import { pageTitle } from '../utils/page-title.util';

@Component({
  selector: 'app-missing',
  imports: [RouterLink],
  template: `
    <div class="grid min-h-0 flex-1 place-content-center justify-items-center gap-4 p-6">
      <h1 class="max-w-100 text-center text-base font-semibold outline-none" tabindex="-1">
        {{ text().problems.missing }}
      </h1>
      <a class="btn btn-secondary" routerLink="/">{{ text().problems.home }}</a>
    </div>
  `,
})
export default class Missing {
  protected readonly text = inject(Language).text;

  constructor() {
    pageTitle(() => [this.text().problems.missing]);
  }
}
