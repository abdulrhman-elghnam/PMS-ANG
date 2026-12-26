import { Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Live } from '@core/http/live.service';
import { loadPages } from '@core/http/load.util';
import { Server } from '@core/http/server.service';
import { Messages } from '@core/ui/messages.service';
import type { Notification } from '../models/notification.model';
import { Unread } from './unread.service';

@Service({ autoProvided: false })
export class Notifications {
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly unread = inject(Unread);
  private readonly justRead = signal<ReadonlySet<number>>(new Set());

  readonly pages = loadPages<Notification>(() => ({ path: '/notifications' }));

  constructor() {
    inject(Live)
      .news.pipe(takeUntilDestroyed())
      .subscribe(() => this.pages.first.reload());
  }

  isUnread({ id, readAt }: Notification): boolean {
    return !readAt && !this.justRead().has(id);
  }

  read(id: number) {
    this.mark([id], `/notifications/${id}/read`);
  }

  readAll() {
    this.mark(
      this.pages.items().map(({ id }) => id),
      '/notifications/read-all',
    );
  }

  private mark(ids: number[], path: string) {
    void this.messages.attempt(async () => {
      await this.server.post(path);
      this.justRead.update((before) => new Set([...before, ...ids]));
      this.unread.reload();
    });
  }
}
