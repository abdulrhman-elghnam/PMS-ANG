import { Component, afterNextRender, inject, input, output, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { type Problem, problemOf } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { codeOf, codeRules } from '@shared/utils/rules.util';
import { countdown } from '../utils/countdown.util';

const SECONDS_BETWEEN = 30;

@Component({
  selector: 'app-code-step',
  imports: [Field, FormRoot, Notice],
  host: { class: 'flex flex-col gap-5' },
  template: `
    <p id="code-sent" class="text-ink-2 wrap-anywhere" role="status">
      {{ renewed() ? text().code.sentAgain(email()) : text().code.sent(email()) }}
    </p>
    @if (problem(); as problem) {
      <app-notice role="alert" [message]="problem.message" />
    }
    <form class="flex flex-col gap-5" [formRoot]="fields">
      <app-field
        type="digits"
        autocomplete="one-time-code"
        describedBy="code-sent"
        [label]="text().fields.code"
        [help]="text().code.help"
        [field]="fields.code"
        (input)="tidy()"
      />
      <button type="submit" class="btn btn-large btn-primary" [disabled]="fields().submitting()">
        {{ text().code.action }}
      </button>
    </form>
    <div class="flex flex-col items-start gap-2 text-ink-2">
      <p>{{ text().code.missing }}</p>
      <button
        type="button"
        class="link disabled:text-ink-3 disabled:no-underline"
        [disabled]="seconds() > 0 || busy()"
        (click)="sendAgain()"
      >
        {{ seconds() > 0 ? text().code.againIn(seconds()) : text().code.again }}
      </button>
      <button type="button" class="link" (click)="back.emit()">
        {{ text().code.otherEmail }}
      </button>
    </div>
  `,
})
export class CodeStep {
  protected readonly text = inject(Language).text;

  readonly email = input.required<string>();
  readonly send = input.required<() => Promise<unknown>>();
  readonly finish = input.required<(code: string) => Promise<unknown>>();
  readonly back = output();

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly seconds = signal(SECONDS_BETWEEN);
  protected readonly renewed = signal(false);
  protected readonly busy = signal(false);

  private readonly model = signal({ code: '' });
  protected readonly fields = form(
    this.model,
    (path) => codeRules(path.code),
    sending(this.problem, this.text, () => this.finish()(this.model().code)),
  );

  constructor() {
    countdown(this.seconds);
    afterNextRender(() => this.fields.code().focusBoundControl());
  }

  protected tidy() {
    this.fields.code().value.update(codeOf);
  }

  protected async sendAgain() {
    this.busy.set(true);
    this.problem.set(undefined);
    try {
      await this.send()();
      this.renewed.set(true);
      this.seconds.set(SECONDS_BETWEEN);
      this.fields().reset({ code: '' });
      this.fields.code().focusBoundControl();
    } catch (error) {
      this.problem.set(problemOf(error, this.text()));
    }
    this.busy.set(false);
  }
}
