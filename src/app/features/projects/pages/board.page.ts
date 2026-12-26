import { LiveAnnouncer } from '@angular/cdk/a11y';
import { type CdkDragDrop, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  Component,
  DOCUMENT,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { Language } from '@core/language/language.service';
import { Screen } from '@core/ui/screen.service';
import { Waiting } from '@shared/components/waiting.component';
import type { Card } from '@shared/models/card.model';
import { BoardColumn } from '../components/board-column.component';
import { CurrentProject } from '../data-access/current-project.service';
import { Tasks } from '../data-access/tasks.service';
import type { Column } from '../models/board.model';
import { matches, positionAt } from '../utils/cards.util';

const STEPS: Record<string, { lane: number; place: number } | undefined> = {
  ArrowUp: { lane: 0, place: -1 },
  ArrowDown: { lane: 0, place: 1 },
  ArrowLeft: { lane: -1, place: 0 },
  ArrowRight: { lane: 1, place: 0 },
};

@Component({
  selector: 'app-board',
  imports: [BoardColumn, CdkDropListGroup, CdkScrollable, Waiting],
  template: `
    @if (tasks.board.hasValue()) {
      @if (screen.phone()) {
        <div class="flex shrink-0 gap-5 overflow-x-auto border-b border-line bg-panel px-4">
          @for (column of tasks.columns(); track column.id) {
            <button
              type="button"
              class="tab"
              [attr.aria-current]="column.id === tasks.columnShown() ? 'true' : null"
              (click)="tasks.columnShown.set(column.id)"
            >
              {{ column.name }}
            </button>
          }
        </div>
      }
      <div
        cdkDropListGroup
        cdkScrollable
        class="relative flex min-h-0 flex-1 gap-5 overflow-x-auto px-4 pt-4 md:px-6"
      >
        @for (lane of shown(); track lane.column.id) {
          <app-board-column
            class="flex-1 md:min-w-65"
            [column]="lane.column"
            [cards]="lane.cards"
            [movable]="movable()"
            [filtered]="filtered()"
            (dragged)="dragging.set($event)"
            (dropped)="drop($event)"
            (pressed)="press($event)"
          />
        }
      </div>
      <p id="board-help" hidden>{{ text().board.help }}</p>
    } @else {
      <app-waiting class="p-4 md:p-6" [for]="tasks.board" />
    }
  `,
})
export default class BoardPage {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly current = inject(CurrentProject);
  private readonly injector = inject(Injector);
  private readonly language = inject(Language);
  private readonly page = inject(DOCUMENT);
  protected readonly screen = inject(Screen);
  protected readonly tasks = inject(Tasks);
  protected readonly text = this.language.text;

  protected readonly movable = computed(() => this.current.can('task.update'));
  protected readonly filtered = computed(() => {
    const { assigneeId, priority, search } = this.current.filter();
    return !!(assigneeId || priority || search.trim());
  });

  protected readonly dragging = signal(false);
  private readonly lanes = linkedSignal<{ columns: Column[]; dragging: boolean }, Column[]>({
    source: () => ({ columns: this.tasks.columns(), dragging: this.dragging() }),
    computation: ({ columns, dragging }, before) => (dragging && before ? before.value : columns),
  });
  protected readonly shown = computed(() => {
    const filter = { ...this.current.filter(), columnId: '' };
    const lanes = this.lanes().map((column) => ({
      column,
      cards: column.tasks.filter((card) => matches(card, filter)),
    }));
    if (!this.screen.phone()) return lanes;
    return lanes.filter(({ column }) => column.id === this.tasks.columnShown());
  });

  protected drop(event: CdkDragDrop<Column, Column, Card>) {
    const { container, currentIndex, item, previousContainer, previousIndex } = event;
    if (container === previousContainer && currentIndex === previousIndex) return;
    this.put(item.data as Card, container.data.id, currentIndex);
  }

  protected press({ event, card, index }: { event: KeyboardEvent; card: Card; index: number }) {
    const step = STEPS[event.key];
    if (!event.altKey || !step || !this.movable()) return;
    event.preventDefault();
    const columns = this.lanes();
    const from = columns.findIndex(({ id }) => id === card.columnId);
    const forward = this.language.code() === 'ar' ? -1 : 1;
    const column = columns[from + step.lane * forward];
    if (!column) return;

    const others = this.cardsOf(column).filter(({ id }) => id !== card.id);
    const place = Math.min(index + step.place, others.length);
    if (place < 0 || (!step.lane && place === index)) return;
    this.tasks.columnShown.set(column.id);
    this.put(card, column.id, place);
    const said = this.text().board.moved(column.name, place + 1, others.length + 1);
    void this.announcer.announce(said, 'assertive');
    afterNextRender(() => this.page.getElementById(`card-${card.id}`)?.focus(), {
      injector: this.injector,
    });
  }

  private put(card: Card, columnId: string, index: number) {
    const column = this.lanes().find(({ id }) => id === columnId);
    const latest = this.tasks.columns().find(({ id }) => id === columnId);
    if (!column || !latest) return;
    const isOther = ({ id }: Card) => id !== card.id;
    const position = positionAt(
      latest.tasks.filter(isOther),
      this.cardsOf(column).filter(isOther),
      index,
    );
    void this.tasks.move(card, columnId, position);
  }

  private cardsOf({ tasks }: Column): Card[] {
    const filter = { ...this.current.filter(), columnId: '' };
    return tasks.filter((card) => matches(card, filter));
  }
}
