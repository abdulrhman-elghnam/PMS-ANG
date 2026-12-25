import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideCheck } from '@lucide/angular';
import { filter } from 'rxjs';
import { byDay } from '../language/by-day';
import { Dates } from '../language/dates';
import { Events } from '../language/events';
import { Language } from '../language/language';
import { EventRow } from '../parts/event-row';
import { PageTop } from '../parts/page-top';
import { Section } from '../parts/section';
import { ShowMore } from '../parts/show-more';
import { Waiting } from '../parts/waiting';
import { Live } from '../server/live';
import { loadPages } from '../server/load';
import { Messages } from '../server/messages';
import { Server } from '../server/server';
import type { Notification } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { Unread } from './unread';

@Component({
  selector: 'app-notifications',
  imports: [EventRow, LucideCheck, PageTop, Section, ShowMore, Waiting],
  template: `
    <app-page-top [heading]="text().nav.notifications">
      <button
        actions
        type="button"
        class="btn btn-secondary"
        [disabled]="!unread.count()"
        (click)="readAll()"
      >
        <svg lucideCheck size="20"></svg>
        {{ text().notifications.readAll }}
      </button>
    </app-page-top>
    <div class="page">
      @if (pages.first.hasValue()) {
        @for (day of days(); track day.heading) {
          <app-section [heading]="day.heading">
            <ul class="divide-y divide-line">
              @for (news of day.items; track news.id) {
                <li>
                  <app-event-row
                    [wide]="!!news.place"
                    [entry]="news.entry"
                    [sentence]="news.sentence"
                    [place]="news.place"
                    [unread]="news.unread"
                    (opened)="read(news.id)"
                  />
                </li>
              }
            </ul>
          </app-section>
        } @empty {
          <p class="text-ink-2">{{ text().notifications.empty }}</p>
        }
        <app-show-more [pages]="pages" />
      } @else {
        <app-waiting [for]="pages.first" />
      }
    </div>
  `,
})
export default class Notifications {
  private readonly dates = inject(Dates);
  private readonly events = inject(Events);
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;
  protected readonly unread = inject(Unread);

  private readonly justRead = signal<ReadonlySet<number>>(new Set());
  protected readonly pages = loadPages<Notification>(() => ({ path: '/notifications' }));

  protected readonly days = computed(() =>
    byDay(
      this.pages.items().map((entry) => ({
        id: entry.id,
        entry,
        createdAt: entry.createdAt,
        sentence: this.events.told(entry),
        unread: !entry.readAt && !this.justRead().has(entry.id),
        place: entry.task
          ? {
              key: entry.task.key,
              text: entry.task.title,
              link: this.workspaces.task(entry.workspaceId, entry.task.key),
            }
          : undefined,
      })),
      (time) => this.dates.heading(time),
    ),
  );

  constructor() {
    inject(Live)
      .events.pipe(
        filter(({ type }) => type === 'notification.created' || type === 'reconnected'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.pages.first.reload());
  }

  protected read(id: number) {
    this.mark([id], `/notifications/${id}/read`);
  }

  protected readAll() {
    this.mark(
      this.pages.items().map((news) => news.id),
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
