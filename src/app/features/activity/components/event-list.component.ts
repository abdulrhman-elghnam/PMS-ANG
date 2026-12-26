import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import type { Pages } from '@core/http/load.util';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { Section } from '@shared/components/section.component';
import { ShowMore } from '@shared/components/show-more.component';
import { Waiting } from '@shared/components/waiting.component';
import { byDay } from '@shared/utils/by-day.util';
import { Events, type NameOf } from '../data-access/events.service';
import type { Entry } from '../models/entry.model';
import { EventRow, type Place } from './event-row.component';

@Component({
  selector: 'app-event-list',
  imports: [EventRow, Section, ShowMore, Waiting],
  host: { class: 'page' },
  template: `
    @if (pages().first.hasValue()) {
      @for (day of days(); track day.heading) {
        <app-section [heading]="day.heading">
          <ul class="divide-y divide-line">
            @for (event of day.items; track event.entry.id) {
              <li>
                <app-event-row
                  [entry]="event.entry"
                  [sentence]="event.sentence"
                  [place]="event.place"
                />
              </li>
            }
          </ul>
        </app-section>
      } @empty {
        <p class="text-ink-2">{{ text().activity.empty }}</p>
      }
      <app-show-more [pages]="pages()" />
    } @else {
      <app-waiting [for]="pages().first" />
    }
  `,
})
export class EventList {
  private readonly dates = inject(Dates);
  private readonly events = inject(Events);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  readonly pages = input.required<Pages<Entry>>();
  readonly nameOf = input<NameOf>(() => undefined);
  readonly inProject = input(false, { transform: booleanAttribute });

  protected readonly days = computed(() =>
    byDay(
      this.pages()
        .items()
        .map((entry) => ({
          entry,
          createdAt: entry.createdAt,
          sentence: this.events.described(entry, this.nameOf()),
          place: this.placeOf(entry),
        })),
      (time) => this.dates.heading(time),
    ),
  );

  private placeOf({ projectId, task, workspaceId }: Entry): Place | undefined {
    if (task) {
      return {
        key: task.key,
        text: task.title,
        link: this.workspaces.task(workspaceId, task.key),
      };
    }
    if (this.inProject() || !this.workspaces.projects.hasValue()) return undefined;
    const project = this.workspaces.projects.value().find(({ id }) => id === projectId);
    return project && { text: project.name, link: this.workspaces.link(project.key) };
  }
}
