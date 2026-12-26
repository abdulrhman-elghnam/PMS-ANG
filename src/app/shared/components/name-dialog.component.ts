import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { nameRules } from '../utils/rules.util';
import { DialogActions } from './dialog-actions.component';
import { DialogFrame } from './dialog-frame.component';
import { Field } from './field.component';

export interface Naming {
  title: string;
  action: string;
  name: string;
  most: number;
  run: (name: string) => Promise<unknown>;
}

@Component({
  selector: 'app-name-dialog',
  imports: [DialogActions, DialogFrame, Field, FormRoot],
  template: `
    <app-dialog [heading]="naming.title">
      <form class="flex flex-col gap-4" [formRoot]="fields">
        <app-field [label]="text().fields.name" [field]="fields.name" />
        <app-dialog-actions
          [action]="naming.action"
          [problem]="problem()"
          [busy]="fields().submitting()"
        />
      </form>
    </app-dialog>
  `,
})
export class NameDialog {
  private readonly ref = inject(DialogRef);
  protected readonly naming = inject<Naming>(DIALOG_DATA);
  protected readonly text = inject(Language).text;
  protected readonly problem = signal<Problem | undefined>(undefined);

  private readonly model = signal({ name: this.naming.name });
  protected readonly fields = form(
    this.model,
    (path) => nameRules(path.name, this.naming.most),
    sending(this.problem, this.text, async () => {
      await this.naming.run(this.model().name);
      this.ref.close();
    }),
  );
}
