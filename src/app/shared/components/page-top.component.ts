import { Component, booleanAttribute, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft } from '@lucide/angular';
import { Language } from '@core/language/language.service';
import { pageTitle } from '../utils/page-title.util';

@Component({
  selector: 'app-page-top',
  imports: [LucideArrowLeft, RouterLink],
  host: { class: 'block shrink-0 border-b border-line bg-panel' },
  template: `
    <div
      class="flex h-13 items-center gap-1 px-4 md:h-auto md:gap-2.5 md:px-6 md:pt-4"
      [class]="tabs() ? 'md:pb-1' : 'md:pb-4'"
    >
      @if (back(); as address) {
        <a
          class="btn-icon -ms-2.5 md:hidden"
          [routerLink]="address"
          [attr.aria-label]="text().back"
        >
          <svg lucideArrowLeft size="20" class="rtl:-scale-x-100"></svg>
        </a>
      }
      <h1 class="one-line text-base font-semibold outline-none md:text-xl" tabindex="-1">
        <bdi>{{ heading() }}</bdi>
      </h1>
      @if (note(); as note) {
        <span class="text-xs font-medium text-ink-3 max-md:hidden">{{ note }}</span>
      }
      <div class="ms-auto flex h-9 shrink-0 items-center gap-2 ps-2">
        <ng-content select="[actions]" />
      </div>
    </div>
    <ng-content />
  `,
})
export class PageTop {
  protected readonly text = inject(Language).text;

  readonly heading = input.required<string>();
  readonly part = input('');
  readonly under = input('');
  readonly note = input('');
  readonly back = input<string | readonly string[]>('');
  readonly tabs = input(false, { transform: booleanAttribute });

  constructor() {
    pageTitle(() => [this.part(), this.heading(), this.under()]);
  }
}
