import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { Language } from '../language/language';
import { DialogActions, DialogFrame } from '../parts/dialog';
import { Field } from '../parts/field';
import { nameRules } from '../parts/rules';
import { Select } from '../parts/select';
import { Stage } from '../parts/stage';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { CATEGORIES, type Category } from '../server/types';
import type { Tasks } from './tasks';

@Component({
  selector: 'app-new-column',
  imports: [DialogActions, DialogFrame, Field, FormField, FormRoot, Select, Stage],
  template: `
    <app-dialog [heading]="text().projectSettings.addColumn">
      <form class="flex flex-col gap-4" [formRoot]="fields">
        <app-field [label]="text().fields.name" [field]="fields.name" />
        <app-select
          [heading]="text().fields.kind"
          [choices]="kinds()"
          [formField]="fields.category"
        >
          <app-stage [category]="model().category" />
        </app-select>
        <app-dialog-actions
          [action]="text().projectSettings.addColumn"
          [problem]="problem()"
          [busy]="fields().submitting()"
        />
      </form>
    </app-dialog>
  `,
})
export class NewColumn {
  private readonly ref = inject(DialogRef);
  private readonly tasks = inject<Tasks>(DIALOG_DATA);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly model = signal<{ name: string; category: Category }>({
    name: '',
    category: 'in_progress',
  });
  protected readonly fields = form(
    this.model,
    (path) => nameRules(path.name, 50),
    sending(this.problem, this.text, async () => {
      await this.tasks.addColumn(this.model());
      this.ref.close();
    }),
  );
  protected readonly kinds = computed(() =>
    CATEGORIES.map((value) => ({ value, text: this.text().categories[value] })),
  );
}
