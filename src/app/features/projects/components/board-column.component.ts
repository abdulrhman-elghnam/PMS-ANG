import { CdkDrag, type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Language } from '@core/language/language.service';
import { ColumnHead } from '@shared/components/column-head.component';
import { TaskCard } from '@shared/components/task-card.component';
import type { Card } from '@shared/models/card.model';
import { LiveChanges } from '../data-access/live-changes.service';
import type { Column } from '../models/board.model';

const STEP = 40;

@Component({
  selector: 'app-board-column',
  imports: [CdkDrag, CdkDropList, ColumnHead, RouterLink, TaskCard],
  host: { class: 'flex min-h-0 flex-col gap-2' },
  template: `
    <app-column-head
      compact
      [name]="column().name"
      [category]="column().category"
      [count]="column().tasks.length"
      [limit]="column().wipLimit"
    />
    <ul
      cdkDropList
      cdkDropListHasAnchor
      class="lane relative -mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 pt-1 pb-6"
      [attr.aria-label]="column().name"
      [cdkDropListData]="column()"
      (cdkDropListDropped)="dropped.emit($event)"
    >
      @for (card of shown(); track card.id) {
        <li
          cdkDrag
          class="shrink-0"
          [attr.data-drop]="text().board.drop"
          [cdkDragData]="card"
          [cdkDragDisabled]="!movable()"
          [cdkDragStartDelay]="DELAY"
          (cdkDragStarted)="dragged.emit(true)"
          (cdkDragEnded)="dragged.emit(false)"
          (contextmenu)="keepHolding($event)"
        >
          <a
            class="block rounded-lg"
            queryParamsHandling="merge"
            [id]="'card-' + card.id"
            [routerLink]="[]"
            [queryParams]="{ task: card.number }"
            [attr.aria-describedby]="movable() ? 'board-help' : null"
            (keydown)="pressed.emit({ event: $event, card, index: $index })"
          >
            <app-task-card [task]="card" [mover]="changes.movers().get(card.id) ?? null" />
          </a>
        </li>
      }
      @if (hidden(); as count) {
        <li class="shrink-0 text-center">
          <button type="button" class="btn btn-quiet" (click)="most.set(most() + STEP)">
            {{ text().board.more(count) }}
          </button>
        </li>
      } @else if (room() > 0) {
        <li
          class="room flex h-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-edge text-ink-2"
        >
          {{ text().board.room(room()) }}
        </li>
      } @else if (!cards().length) {
        <li class="room py-2 text-ink-2">
          {{ filtered() ? text().board.nothingFound : text().board.empty }}
        </li>
      }
    </ul>
  `,
})
export class BoardColumn {
  protected readonly changes = inject(LiveChanges);
  protected readonly text = inject(Language).text;
  protected readonly DELAY = { touch: 250, mouse: 0 };
  protected readonly STEP = STEP;

  readonly column = input.required<Column>();
  readonly cards = input.required<readonly Card[]>();
  readonly movable = input(false);
  readonly filtered = input(false);
  readonly dragged = output<boolean>();
  readonly dropped = output<CdkDragDrop<Column, Column, Card>>();
  readonly pressed = output<{ event: KeyboardEvent; card: Card; index: number }>();

  protected readonly most = signal(STEP);
  protected readonly shown = computed(() => this.cards().slice(0, this.most()));
  protected readonly hidden = computed(() => this.cards().length - this.shown().length);
  protected readonly room = computed(() => {
    const { tasks, wipLimit } = this.column();
    return wipLimit && !this.filtered() ? wipLimit - tasks.length : 0;
  });

  protected keepHolding(event: PointerEvent) {
    if (event.pointerType === 'touch') event.preventDefault();
  }
}
