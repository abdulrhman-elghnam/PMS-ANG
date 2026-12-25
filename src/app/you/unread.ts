import { Service, computed, inject } from '@angular/core';
import { filter } from 'rxjs';
import { Live } from '../server/live';
import { load } from '../server/load';
import { Session } from '../server/session';

@Service()
export class Unread {
  private readonly session = inject(Session);
  private readonly answer = load<{ count: number }>(() =>
    this.session.me() ? '/notifications/unread-count' : undefined,
  );

  readonly count = computed(() => (this.answer.hasValue() ? this.answer.value().count : 0));

  constructor() {
    inject(Live)
      .events.pipe(filter(({ type }) => type === 'notification.created' || type === 'reconnected'))
      .subscribe(() => this.reload());
  }

  reload() {
    this.answer.reload();
  }
}
