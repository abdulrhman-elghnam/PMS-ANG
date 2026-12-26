import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { RouterLink, type UrlTree } from '@angular/router';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Avatar } from '@shared/components/avatar.component';
import type { Entry } from '../models/entry.model';

export interface Place {
  key?: string;
  text: string;
  link: UrlTree | string[];
}

@Component({
  selector: 'app-event-row',
  imports: [Avatar, RouterLink],
  host: { class: 'flex items-start gap-3 px-4 py-3', '[class.row-link]': 'wide()' },
  template: `
    <app-avatar [person]="entry().actor" />
    <div class="min-w-0 flex-1 pt-0.5">
      <p class="wrap-anywhere">
        <bdi class="font-medium">{{ entry().actor?.fullName ?? text().someone }}</bdi>{{
          text().activity.after
        }}
        {{ sentence() }}
      </p>
      @if (place(); as place) {
        <a
          class="one-line mt-0.5 rounded-sm text-xs text-ink-2 hover:underline"
          [routerLink]="place.link"
          (click)="opened.emit()"
        >
          @if (place.key; as key) {
            <span class="me-1.5 shrink-0">{{ key }}</span>
          }
          <bdi>{{ place.text }}</bdi>
        </a>
      }
    </div>
    <span class="flex h-6 shrink-0 items-center gap-2 text-xs text-ink-3">
      {{ time() }}
      @if (unread()) {
        <span class="size-2 rounded-full bg-amber">
          <span class="sr-only">{{ text().notifications.unread }}</span>
        </span>
      }
    </span>
  `,
})
export class EventRow {
  private readonly dates = inject(Dates);
  protected readonly text = inject(Language).text;

  readonly entry = input.required<Entry>();
  readonly sentence = input.required<string>();
  readonly place = input<Place>();
  readonly unread = input(false);
  readonly dated = input(false, { transform: booleanAttribute });
  readonly wide = input(false, { transform: booleanAttribute });
  readonly opened = output();

  protected readonly time = computed(() => {
    const { createdAt } = this.entry();
    return this.dated() ? this.dates.moment(createdAt) : this.dates.ago(createdAt);
  });
}
