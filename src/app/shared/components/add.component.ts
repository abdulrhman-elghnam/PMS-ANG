import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { DialogActions } from './dialog-actions.component';
import { DialogFrame } from './dialog-frame.component';
import { type Choice, Select } from './select.component';

export interface Addition {
  title: string;
  label: string;
  action: string;
  choices: Choice[];
  none: string;
  roles?: Choice[];
  run: (chosen: string, role: string) => Promise<unknown>;
}

@Component({
  selector: 'app-add',
  imports: [DialogActions, DialogFrame, FormField, FormRoot, Select],
  template: `
    <app-dialog [heading]="addition.title">
      @if (addition.choices.length) {
        <form class="flex flex-col gap-4" [formRoot]="fields">
          <app-select
            [heading]="addition.label"
            [choices]="addition.choices"
            [formField]="fields.chosen"
          />
          @if (addition.roles; as roles) {
            <app-select
              [heading]="text().fields.role"
              [choices]="roles"
              [formField]="fields.role"
            />
          }
          <app-dialog-actions
            [action]="addition.action"
            [problem]="problem()"
            [busy]="fields().submitting()"
          />
        </form>
      } @else {
        <p class="text-ink-2">{{ addition.none }}</p>
        <div class="flex justify-end pt-6">
          <button type="button" class="btn btn-secondary" data-focus (click)="ref.close()">
            {{ text().close }}
          </button>
        </div>
      }
    </app-dialog>
  `,
})
export class Add {
  protected readonly text = inject(Language).text;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly addition = inject<Addition>(DIALOG_DATA);
  protected readonly problem = signal<Problem | undefined>(undefined);

  private readonly answers = signal({
    chosen: this.addition.choices[0]?.value ?? '',
    role: this.addition.roles?.at(-1)?.value ?? '',
  });
  protected readonly fields = form(
    this.answers,
    (path) => required(path.chosen),
    sending(this.problem, this.text, async () => {
      const { chosen, role } = this.answers();
      await this.addition.run(chosen, role);
      this.ref.close(true);
    }),
  );
}
