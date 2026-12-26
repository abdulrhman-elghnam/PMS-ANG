import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Live } from '@core/http/live.service';
import { Language } from '@core/language/language.service';
import { PhoneBar } from './phone-bar.component';
import { Sidebar } from './sidebar.component';

@Component({
  selector: 'app-shell',
  imports: [PhoneBar, RouterOutlet, Sidebar],
  host: { class: 'flex h-dvh max-md:flex-col' },
  template: `
    <button
      type="button"
      class="btn btn-primary fixed start-4 -top-12 z-10 focus:top-4"
      (click)="content.focus()"
    >
      {{ text().nav.skip }}
    </button>
    <app-sidebar class="w-58 shrink-0 max-md:hidden" />
    <main #content class="flex min-h-0 min-w-0 flex-1 flex-col outline-none" tabindex="-1">
      <router-outlet />
    </main>
    <app-phone-bar class="shrink-0 md:hidden" />
  `,
})
export default class Shell {
  protected readonly text = inject(Language).text;

  constructor() {
    inject(Live).start();
  }
}
