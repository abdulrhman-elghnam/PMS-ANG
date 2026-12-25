import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Language } from './language/language';

@Component({
  selector: 'app-missing',
  imports: [RouterLink],
  template: `
    <main class="grid min-h-0 flex-1 place-content-center justify-items-center gap-4 p-6">
      <h1 class="max-w-100 text-center text-base font-semibold outline-none" tabindex="-1">
        {{ text().problems.missing }}
      </h1>
      <a class="btn btn-secondary" routerLink="/">{{ text().problems.home }}</a>
    </main>
  `,
})
export default class Missing {
  protected readonly text = inject(Language).text;
}
