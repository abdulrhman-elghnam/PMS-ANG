import { CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, computed, inject, input, signal } from '@angular/core';
import { LucideCheck, LucidePlus, LucideSearch } from '@lucide/angular';
import type { Person } from '@core/http/api.model';
import { Language } from '@core/language/language.service';
import { Avatar } from '@shared/components/avatar.component';
import type { Card } from '@shared/models/card.model';
import { CurrentProject } from '../data-access/current-project.service';
import { Tasks } from '../data-access/tasks.service';

@Component({
  selector: 'app-assignees',
  imports: [
    Avatar,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    CdkTrapFocus,
    LucideCheck,
    LucidePlus,
    LucideSearch,
  ],
  host: { class: 'flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 max-md:gap-x-2' },
  template: `
    @for (person of card().assignees; track person.id) {
      <span class="flex min-w-0 items-center gap-2">
        <app-avatar [person]="person" />
        <span class="one-line max-md:sr-only">
          <bdi>{{ person.fullName }}</bdi>
        </span>
      </span>
    } @empty {
      <span class="text-ink-3">{{ text().task.nobody }}</span>
    }
    @if (editable()) {
      <button
        #origin="cdkOverlayOrigin"
        type="button"
        class="btn-icon"
        cdkOverlayOrigin
        [attr.aria-label]="text().task.choosePeople"
        [attr.aria-expanded]="opened()"
        (click)="open()"
      >
        <svg lucidePlus size="18"></svg>
      </button>
      <ng-template
        cdkConnectedOverlay
        cdkConnectedOverlayPush
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayOpen]="opened()"
        (overlayOutsideClick)="leave($event, origin)"
        (detach)="opened.set(false)"
      >
        <div
          class="menu my-1.5 w-65"
          role="dialog"
          cdkTrapFocus
          cdkTrapFocusAutoCapture
          [attr.aria-label]="text().task.choosePeople"
        >
          <label class="relative mb-1 flex items-center">
            <span class="sr-only">{{ text().task.findPerson }}</span>
            <svg
              lucideSearch
              size="16"
              class="pointer-events-none absolute start-2.5 text-ink-3"
            ></svg>
            <input
              #search
              type="search"
              dir="auto"
              cdkFocusInitial
              class="h-9 w-full rounded-md bg-sunken ps-8 pe-2 text-base placeholder:text-ink-3 focus-visible:-outline-offset-2 md:text-sm"
              [placeholder]="text().task.findPerson"
              (input)="searched.set(search.value)"
            />
          </label>
          <ul class="max-h-80 overflow-y-auto">
            @for (row of rows(); track row.person.id) {
              <li>
                <label
                  class="menu-item relative has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand"
                >
                  <input
                    type="checkbox"
                    class="sr-only"
                    [checked]="row.isAssigned"
                    (change)="toggle(row.person, !row.isAssigned)"
                  />
                  <app-avatar [person]="row.person" />
                  <span class="one-line flex-1">
                    <bdi>{{ row.person.fullName }}</bdi>
                  </span>
                  @if (row.isAssigned) {
                    <svg lucideCheck size="18" class="shrink-0 text-brand"></svg>
                  }
                </label>
              </li>
            } @empty {
              <li class="px-2.5 py-2 text-ink-2">{{ text().task.nobodyFound }}</li>
            }
          </ul>
        </div>
      </ng-template>
    }
  `,
})
export class Assignees {
  private readonly current = inject(CurrentProject);
  private readonly tasks = inject(Tasks);
  protected readonly text = inject(Language).text;

  readonly card = input.required<Card>();
  readonly editable = input(false);

  protected readonly opened = signal(false);
  protected readonly searched = signal('');
  protected readonly rows = computed(() => {
    const words = this.searched().trim().toLowerCase();
    const assigned = new Set(this.card().assignees.map(({ id }) => id));
    return this.current
      .people()
      .filter(({ fullName }) => fullName.toLowerCase().includes(words))
      .map((person) => ({ person, isAssigned: assigned.has(person.id) }));
  });

  protected open() {
    this.searched.set('');
    this.opened.update((opened) => !opened);
  }

  protected leave(event: Event, { elementRef }: CdkOverlayOrigin) {
    const button = elementRef.nativeElement as HTMLElement;
    if (!button.contains(event.target as Node)) this.opened.set(false);
  }

  protected toggle(person: Person, isAssigned: boolean) {
    void this.tasks.assign(this.card(), person, isAssigned);
  }
}
