import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength } from '@angular/forms/signals';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { DateField } from '@shared/components/date-field.component';
import { DialogActions } from '@shared/components/dialog-actions.component';
import { DialogFrame } from '@shared/components/dialog-frame.component';
import { Field } from '@shared/components/field.component';
import { PriorityMark } from '@shared/components/priority-mark.component';
import { Select } from '@shared/components/select.component';
import { Stage } from '@shared/components/stage.component';
import { PRIORITIES, type Priority } from '@shared/models/card.model';
import { nameRules } from '@shared/utils/rules.util';
import type { Tasks } from '../data-access/tasks.service';
import type { Task } from '../models/task.model';

@Component({
  selector: 'app-new-task',
  imports: [
    DateField,
    DialogActions,
    DialogFrame,
    Field,
    FormField,
    FormRoot,
    PriorityMark,
    Select,
    Stage,
  ],
  template: `
    <app-dialog [heading]="text().newTask.title">
      <form class="flex flex-col gap-4" [formRoot]="fields">
        <app-field [label]="text().fields.title" [field]="fields.title" />
        <app-field
          [label]="text().fields.description"
          [placeholder]="text().newTask.hint"
          [rows]="4"
          [field]="fields.description"
        />
        <div class="grid gap-4 md:grid-cols-2">
          <app-select
            [heading]="text().fields.column"
            [choices]="columns()"
            [formField]="fields.columnId"
          >
            <app-stage [category]="category()" />
          </app-select>
          <app-select
            [heading]="text().fields.priority"
            [choices]="priorities()"
            [formField]="fields.priority"
          >
            <app-priority-mark [level]="model().priority" />
          </app-select>
        </div>
        <app-date-field [heading]="text().fields.dueDate" [formField]="fields.dueDate" />
        <app-dialog-actions
          [action]="text().newTask.action"
          [problem]="problem()"
          [busy]="fields().submitting()"
        />
      </form>
    </app-dialog>
  `,
})
export class NewTask {
  private readonly ref = inject<DialogRef<Task>>(DialogRef);
  private readonly tasks = inject<Tasks>(DIALOG_DATA);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly model = signal({
    title: '',
    description: '',
    columnId: this.tasks.columnShown(),
    priority: 'none' as Priority,
    dueDate: '',
  });
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.title, 200);
      maxLength(path.description, 50_000);
    },
    sending(this.problem, this.text, async () => {
      const { dueDate, ...task } = this.model();
      this.ref.close(await this.tasks.create({ ...task, dueDate: dueDate || null }));
    }),
  );

  protected readonly columns = computed(() =>
    this.tasks.columns().map(({ id, name }) => ({ value: id, text: name })),
  );
  protected readonly category = computed(() => {
    const { columnId } = this.model();
    return this.tasks.columns().find(({ id }) => id === columnId)?.category ?? 'todo';
  });
  protected readonly priorities = computed(() =>
    PRIORITIES.map((value) => ({ value, text: this.text().priorities[value] })),
  );
}
