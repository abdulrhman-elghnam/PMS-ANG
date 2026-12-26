import { Component, computed, inject } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { EventRow } from '@features/activity';
import { PageTop } from '@shared/components/page-top.component';
import { Section } from '@shared/components/section.component';
import { ShowMore } from '@shared/components/show-more.component';
import { Waiting } from '@shared/components/waiting.component';
import { byDay } from '@shared/utils/by-day.util';
import { isolated } from '@shared/utils/isolated.util';
import { Notifications } from '../data-access/notifications.service';
import { Unread } from '../data-access/unread.service';
import type { Notification } from '../models/notification.model';

@Component({
  selector: 'app-notifications',
  imports: [EventRow, LucideCheck, PageTop, Section, ShowMore, Waiting],
  providers: [Notifications],
  template: `
    <app-page-top [heading]="text().nav.notifications">
      <button
        actions
        type="button"
        class="btn btn-secondary"
        [disabled]="!unread.count()"
        (click)="notifications.readAll()"
      >
        <svg lucideCheck size="20"></svg>
        {{ text().notifications.readAll }}
      </button>
    </app-page-top>
    <div class="page">
      @if (notifications.pages.first.hasValue()) {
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
                    (opened)="notifications.read(news.id)"
                  />
                </li>
              }
            </ul>
          </app-section>
        } @empty {
          <p class="text-ink-2">{{ text().notifications.empty }}</p>
        }
        <app-show-more [pages]="notifications.pages" />
      } @else {
        <app-waiting [for]="notifications.pages.first" />
      }
    </div>
  `,
})
export default class NotificationsPage {
  private readonly dates = inject(Dates);
  private readonly workspaces = inject(Workspaces);
  protected readonly notifications = inject(Notifications);
  protected readonly text = inject(Language).text;
  protected readonly unread = inject(Unread);

  protected readonly days = computed(() =>
    byDay(
      this.notifications.pages.items().map((entry) => ({
        id: entry.id,
        entry,
        createdAt: entry.createdAt,
        sentence: this.sentenceOf(entry),
        unread: this.notifications.isUnread(entry),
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

  private sentenceOf({ changes, reason }: Notification): string {
    const say = this.text().notifications;
    const { from, to } = changes?.['column'] ?? {};
    switch (reason) {
      case 'assigned':
        return say.assigned;
      case 'mentioned':
        return say.mentioned;
      case 'commented':
        return say.commented;
      case 'status_changed':
        return say.moved(isolated(from), isolated(to));
      case 'due_soon':
        return say.dueSoon;
    }
  }
}
