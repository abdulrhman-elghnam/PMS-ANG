import { Service, computed, inject } from '@angular/core';
import { Session } from '@core/auth/session.service';
import { Live } from '@core/http/live.service';
import { load } from '@core/http/load.util';

@Service()
export class Unread {
  private readonly session = inject(Session);
  private readonly answer = load<{ count: number }>(() =>
    this.session.me() ? '/notifications/unread-count' : undefined,
  );

  readonly count = computed(() => (this.answer.hasValue() ? this.answer.value().count : 0));

  constructor() {
    inject(Live).news.subscribe(() => this.reload());
  }

  reload() {
    this.answer.reload();
  }
}
