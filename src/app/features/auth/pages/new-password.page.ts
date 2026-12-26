import { Component, inject, input, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Session } from '@core/auth/session.service';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { emailRules, newPasswordRules } from '@shared/utils/rules.util';
import { CodeStep } from '../components/code-step.component';
import { Gate } from '../components/gate.component';

@Component({
  selector: 'app-new-password',
  imports: [CodeStep, Field, FormRoot, Gate, Notice, RouterLink],
  template: `
    <app-gate [heading]="codeSent() ? text().code.title : text().newPassword.title">
      @if (codeSent()) {
        <app-code-step
          [email]="model().email"
          [send]="sendCode"
          [finish]="replace"
          (back)="codeSent.set(false)"
        />
      } @else {
        <p class="text-ink-2">{{ text().newPassword.text }}</p>
        @if (problem(); as problem) {
          <app-notice role="alert" [message]="problem.message" />
        }
        <form class="flex flex-col gap-5" [formRoot]="fields">
          <app-field
            type="email"
            autocomplete="username"
            [label]="text().fields.email"
            [field]="fields.email"
          />
          <app-field
            type="password"
            autocomplete="new-password"
            [label]="text().fields.newPassword"
            [help]="text().passwordHelp"
            [field]="fields.newPassword"
          />
          <button
            type="submit"
            class="btn btn-large btn-primary"
            [disabled]="fields().submitting()"
          >
            {{ text().newPassword.action }}
          </button>
        </form>
        @if (session.me()) {
          <a class="link self-start" [routerLink]="next() ?? '/'">{{ text().cancel }}</a>
        } @else {
          <p class="text-ink-2">
            {{ text().newPassword.known }}
            <a class="link" routerLink="/sign-in" [queryParams]="{ next: next() }">
              {{ text().signIn.title }}
            </a>
          </p>
        }
      }
    </app-gate>
  `,
})
export default class NewPasswordPage {
  private readonly router = inject(Router);
  protected readonly session = inject(Session);
  protected readonly text = inject(Language).text;

  readonly next = input<string>();

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly codeSent = signal(false);

  protected readonly model = signal({ email: typedEmail(), newPassword: '' });
  protected readonly fields = form(
    this.model,
    (path) => {
      emailRules(path.email);
      newPasswordRules(path.newPassword);
    },
    sending(this.problem, this.text, async () => {
      await this.sendCode();
      this.codeSent.set(true);
    }),
  );

  protected readonly sendCode = () => this.session.sendPasswordCode(this.model().email);

  protected readonly replace = async (code: string) => {
    await this.session.resetPassword({ ...this.model(), code });
    await this.router.navigateByUrl(this.next() ?? '/');
  };
}

function typedEmail(): string {
  const state = history.state as { email?: string } | null;
  return state?.email ?? '';
}
