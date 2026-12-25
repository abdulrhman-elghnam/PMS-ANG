import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { Language } from '../language/language';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { DialogActions, DialogFrame } from './dialog';
import { Field } from './field';
import { type Choice, Select } from './select';

export interface Question {
  title: string;
  details: string;
  action: string;
  run: (chosen: string) => Promise<unknown>;
  word?: string;
  choice?: { heading: string; choices: Choice[] };
  safe?: boolean;
}

@Component({
  selector: 'app-confirm',
  imports: [DialogActions, DialogFrame, Field, FormField, FormRoot, Select],
  template: `
    <app-dialog [heading]="question.title">
      <form class="flex flex-col gap-4" [formRoot]="fields">
        <p class="text-ink-2">{{ question.details }}</p>
        @if (question.choice; as choice) {
          <app-select
            [heading]="choice.heading"
            [choices]="choice.choices"
            [formField]="fields.choice"
          />
        }
        @if (question.word; as word) {
          <app-field type="code" [label]="text().typeToConfirm(word)" [field]="fields.word" />
        }
        <app-dialog-actions
          [action]="question.action"
          [problem]="problem()"
          [busy]="fields().submitting() || wrongWord()"
          [danger]="!question.safe"
        />
      </form>
    </app-dialog>
  `,
})
export class Confirm {
  protected readonly text = inject(Language).text;
  private readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly question = inject<Question>(DIALOG_DATA);
  protected readonly problem = signal<Problem | undefined>(undefined);

  private readonly answers = signal({
    choice: this.question.choice?.choices[0]?.value ?? '',
    word: '',
  });
  protected readonly fields = form(
    this.answers,
    sending(this.problem, this.text, async () => {
      await this.question.run(this.answers().choice);
      this.ref.close(true);
    }),
  );

  protected wrongWord(): boolean {
    return !!this.question.word && this.answers().word.trim() !== this.question.word;
  }
}
