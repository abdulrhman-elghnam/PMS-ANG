import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, Injector, afterNextRender, inject } from '@angular/core';
import { LucideGripVertical, LucidePlus, LucideTrash2 } from '@lucide/angular';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import { Confirm, type Question } from '@shared/components/confirm.component';
import { InlineText } from '@shared/components/inline-text.component';
import { Stage } from '@shared/components/stage.component';
import { Waiting } from '@shared/components/waiting.component';
import { latinDigits } from '@shared/utils/rules.util';
import { Tasks } from '../data-access/tasks.service';
import type { Column } from '../models/board.model';
import { positionAt } from '../utils/cards.util';
import { NewColumn } from './new-column.component';

const MOST = 1000;

@Component({
  selector: 'app-columns',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    InlineText,
    LucideGripVertical,
    LucidePlus,
    LucideTrash2,
    Stage,
    Waiting,
  ],
  host: { class: 'flex w-full flex-col items-start gap-4' },
  template: `
    @if (tasks.board.hasValue()) {
      <ul
        cdkDropList
        cdkDropListLockAxis="y"
        class="sortable panel w-full divide-y divide-line"
        (cdkDropListDropped)="drop($event)"
      >
        @for (column of tasks.columns(); track column.id; let place = $index) {
          <li
            cdkDrag
            class="flex h-13 items-center gap-1.5 bg-panel ps-1.5 pe-2"
            [cdkDragPreviewClass]="['rounded-lg', 'shadow-lifted']"
          >
            <button
              #grip
              type="button"
              cdkDragHandle
              class="btn-icon cursor-grab md:w-6"
              [attr.aria-label]="text().projectSettings.moveColumn(column.name)"
              (keydown)="press($event, column, place, grip)"
            >
              <svg lucideGripVertical size="16"></svg>
            </button>
            <app-stage [category]="column.category" />
            <app-inline-text
              class="-ms-1 flex-1"
              [label]="text().projectSettings.nameOf(column.name)"
              [most]="50"
              [value]="column.name"
              (edited)="tasks.changeColumn(column, { name: $event.after })"
            />
            <span class="ms-1 text-xs text-ink-2 max-md:hidden" aria-hidden="true">
              {{ text().fields.limit }}
            </span>
            <input
              #limit
              class="box h-8 w-18 shrink-0 px-2.5 md:ms-1"
              inputmode="numeric"
              autocomplete="off"
              maxlength="4"
              [attr.aria-label]="text().projectSettings.limitOf(column.name)"
              [placeholder]="text().projectSettings.noLimit"
              [value]="column.wipLimit ?? ''"
              (change)="setLimit(column, limit)"
            />
            <button
              type="button"
              class="btn-icon md:ms-1"
              [attr.aria-label]="text().removeName(column.name)"
              [disabled]="tasks.columns().length < 2"
              (click)="remove(column)"
            >
              <svg lucideTrash2 size="18"></svg>
            </button>
          </li>
        }
      </ul>
      <button type="button" class="btn btn-secondary" (click)="add()">
        <svg lucidePlus size="20"></svg>
        {{ text().projectSettings.addColumn }}
      </button>
    } @else {
      <app-waiting [for]="tasks.board" />
    }
  `,
})
export class Columns {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly dialogs = inject(Dialogs);
  private readonly injector = inject(Injector);
  private readonly messages = inject(Messages);
  protected readonly tasks = inject(Tasks);
  protected readonly text = inject(Language).text;

  protected drop({ currentIndex, previousIndex }: CdkDragDrop<unknown>) {
    const column = this.tasks.columns()[previousIndex];
    if (currentIndex !== previousIndex) this.move(column, currentIndex);
  }

  protected press(event: KeyboardEvent, column: Column, place: number, grip: HTMLElement) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const { length } = this.tasks.columns();
    const next = place + step;
    if (next < 0 || next >= length) return;
    this.move(column, next);
    afterNextRender(() => grip.focus(), { injector: this.injector });
    const said = this.text().projectSettings.columnMoved(column.name, next + 1, length);
    void this.announcer.announce(said, 'assertive');
  }

  protected setLimit(column: Column, box: HTMLInputElement) {
    const typed = latinDigits(box.value.trim());
    const limit = typed ? Number(typed) : null;
    const isRight = limit === null || (Number.isInteger(limit) && limit >= 1 && limit <= MOST);
    if (!isRight) this.messages.problem(this.text().rules.limit);
    box.value = String((isRight ? limit : column.wipLimit) ?? '');
    if (isRight && limit !== column.wipLimit) {
      void this.tasks.changeColumn(column, { wipLimit: limit });
    }
  }

  protected add() {
    void this.dialogs.open(NewColumn, this.tasks);
  }

  protected remove(column: Column) {
    const { projectSettings } = this.text();
    const others = this.tasks.columns().filter(({ id }) => id !== column.id);
    const choices = others.map(({ id, name }) => ({ value: id, text: name }));
    const count = column.tasks.length;
    const question: Question = {
      title: projectSettings.deleteColumnTitle(column.name),
      details: count ? projectSettings.deleteColumnText(count) : projectSettings.deleteEmptyColumn,
      action: projectSettings.deleteColumn,
      choice: count ? { heading: projectSettings.moveTasksTo, choices } : undefined,
      run: (chosen) => this.tasks.removeColumn(column, chosen || others[0].id),
    };
    void this.dialogs.open(Confirm, question);
  }

  private move(column: Column, place: number) {
    const others = this.tasks.columns().filter(({ id }) => id !== column.id);
    void this.tasks.changeColumn(column, { position: positionAt(others, others, place) });
  }
}
