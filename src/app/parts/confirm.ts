import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { Language } from '../language/language';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { DialogFrame } from './dialog';
import { Field } from './field';
import { Notice } from './notice';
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
  imports: [DialogFrame, Field, FormField, FormRoot, Notice, Select],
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
        @if (problem(); as problem) {
          <app-notice role="alert" [message]="problem.message" />
        }
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn btn-quiet" data-focus (click)="ref.close()">
            {{ text().cancel }}
          </button>
          <button
            type="submit"
            class="btn"
            [class]="question.safe ? 'btn-primary' : 'btn-danger'"
            [disabled]="fields().submitting() || wrongWord()"
          >
            {{ question.action }}
          </button>
        </div>
      </form>
    </app-dialog>
  `,
})
export class Confirm {
  protected readonly text = inject(Language).text;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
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
