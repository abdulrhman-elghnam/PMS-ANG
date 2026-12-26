import { DOCUMENT, Component, afterNextRender, inject, Injector } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, distinctUntilChanged, skip } from 'rxjs';
import { Session } from '@core/auth/session.service';
import { Language } from '@core/language/language.service';
import { Notice } from '@shared/components/notice.component';

@Component({
  selector: 'app-root',
  imports: [Notice, RouterOutlet],
  template: `
    @if (session.unreachable(); as problem) {
      <main class="fixed inset-0 z-10 grid place-items-center bg-board p-6">
        <app-notice
          role="alert"
          class="max-w-120"
          [message]="problem.text"
          [action]="text().tryAgain"
          (act)="problem.retry()"
        />
      </main>
    } @else if (!router.lastSuccessfulNavigation()) {
      <p class="grid min-h-dvh animate-late place-items-center text-ink-2" role="status">
        {{ text().loading }}
      </p>
    }
    <router-outlet />
  `,
})
export class App {
  protected readonly session = inject(Session);
  protected readonly router = inject(Router);
  protected readonly text = inject(Language).text;

  constructor() {
    const page = inject(DOCUMENT);
    const injector = inject(Injector);
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1),
      )
      .subscribe(() =>
        afterNextRender(
          () => {
            if (page.activeElement?.matches('.tab')) return;
            page.querySelector('h1')?.focus({ preventScroll: true });
          },
          { injector },
        ),
      );
  }
}
