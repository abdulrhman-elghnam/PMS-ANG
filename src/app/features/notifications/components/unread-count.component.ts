import { Component, computed, inject } from '@angular/core';
import { Language } from '@core/language/language.service';
import { Unread } from '../data-access/unread.service';

const MOST = 99;

@Component({
  selector: 'app-unread-count',
  host: {
    class:
      'flex h-5 min-w-5 items-center justify-center rounded-full bg-amber px-1.75 text-xs font-medium text-ink empty:hidden',
  },
  template: `
    @if (shown(); as count) {
      {{ count }}<span class="sr-only">{{ text().notifications.unread }}</span>
    }
  `,
})
export class UnreadCount {
  private readonly unread = inject(Unread);
  protected readonly text = inject(Language).text;

  protected readonly shown = computed(() => {
    const count = this.unread.count();
    return count > MOST ? `${MOST}+` : count;
  });
}
