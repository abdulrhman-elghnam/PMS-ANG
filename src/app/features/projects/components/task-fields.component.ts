import { Component, computed, inject, input } from '@angular/core';
import { Dates, type Urgency } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { DateField } from '@shared/components/date-field.component';
import { PriorityMark } from '@shared/components/priority-mark.component';
import { Select } from '@shared/components/select.component';
import { Stage } from '@shared/components/stage.component';
import { type Card, PRIORITIES } from '@shared/models/card.model';
import { OpenTask } from '../data-access/open-task.service';
import { type TaskFields as Fields, Tasks } from '../data-access/tasks.service';
import { positionAt } from '../utils/cards.util';
import { Assignees } from './assignees.component';

const TONES: Record<Urgency, string> = {
  normal: 'text-ink',
  soon: 'font-medium text-amber-ink',
  late: 'font-medium text-red-ink',
  done: 'text-ink-2',
};

@Component({
  selector: 'app-task-fields',
  imports: [Assignees, DateField, PriorityMark, Select, Stage],
  host: { class: 'flex flex-col gap-0.5' },
  template: `
    <div class="field-row">
      <span>{{ text().fields.column }}</span>
      @if (editable()) {
        <app-select
          kind="plain"
          [label]="text().fields.column"
          [choices]="columns()"
          [value]="card().columnId"
          (chosen)="move($event)"
        >
          <app-stage [category]="column()?.category ?? 'todo'" />
        </app-select>
      } @else {
        <app-stage [category]="column()?.category ?? 'todo'" />
        <p class="one-line">
          <bdi>{{ column()?.name }}</bdi>
        </p>
      }
    </div>
    <div class="field-row">
      <span>{{ text().fields.assignees }}</span>
      <app-assignees [card]="card()" [editable]="editable()" />
    </div>
    <div class="field-row">
      <span>{{ text().fields.priority }}</span>
      @if (editable()) {
        <app-select
          kind="plain"
          [label]="text().fields.priority"
          [choices]="priorities()"
          [value]="card().priority"
          (chosen)="choosePriority($event)"
        >
          <app-priority-mark [level]="card().priority" />
        </app-select>
      } @else {
        <app-priority-mark [level]="card().priority" />
        {{ text().priorities[card().priority] }}
      }
    </div>
    <div class="field-row">
      <span>{{ text().fields.dueDate }}</span>
      @if (editable()) {
        <app-date-field
          [value]="card().dueDate ?? ''"
          [shown]="due().text"
          [tone]="due().tone"
          (chosen)="save({ dueDate: $event || null })"
        />
      } @else {
        <p [class]="due().tone">{{ due().text || text().task.noDate }}</p>
      }
    </div>
    @if (created(); as created) {
      <div class="field-row max-md:hidden">
        <span>{{ text().task.created }}</span>
        <p>{{ created }}</p>
      </div>
    }
  `,
})
export class TaskFields {
  private readonly dates = inject(Dates);
  private readonly open = inject(OpenTask);
  private readonly tasks = inject(Tasks);
  protected readonly text = inject(Language).text;

  readonly card = input.required<Card>();
  readonly editable = input(false);

  protected readonly columns = computed(() =>
    this.tasks.columns().map(({ id, name }) => ({ value: id, text: name })),
  );
  protected readonly column = computed(() =>
    this.tasks.columns().find(({ id }) => id === this.card().columnId),
  );
  protected readonly priorities = computed(() =>
    PRIORITIES.map((value) => ({ value, text: this.text().priorities[value] })),
  );
  protected readonly due = computed(() => {
    const card = this.card();
    const urgency = this.dates.urgency(card);
    const tone = TONES[urgency];
    if (!card.dueDate) return { text: '', tone };
    const day = this.dates.day(card.dueDate);
    if (urgency !== 'late') return { text: day, tone };
    return { text: this.text().task.daysLate(day, -this.dates.daysUntil(card.dueDate)), tone };
  });
  protected readonly created = computed(() => {
    const { details } = this.open;
    if (!details.hasValue()) return '';
    const { createdAt, createdBy } = details.value();
    const name = createdBy?.fullName ?? this.text().someone;
    return this.text().task.createdBy(this.dates.short(createdAt), name);
  });

  protected save(changes: Partial<Fields>) {
    void this.tasks.attempt(this.open.save(changes));
  }

  protected choosePriority(chosen: string) {
    const priority = PRIORITIES.find((level) => level === chosen);
    if (priority) this.save({ priority });
  }

  protected move(columnId: string) {
    const column = this.tasks.columns().find(({ id }) => id === columnId);
    if (!column) return;
    const { tasks } = column;
    void this.tasks.move(this.card(), columnId, positionAt(tasks, tasks, tasks.length));
  }
}
