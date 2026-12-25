import { Component, inject, input, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Language } from '../language/language';
import { Field } from '../parts/field';
import { Notice } from '../parts/notice';
import { emailRules, newPasswordRules } from '../parts/rules';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Server } from '../server/server';
import { Session } from '../server/session';
import { CodeStep } from './code-step';
import { Gate } from './gate';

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
        <p class="text-ink-2">
          {{ text().newPassword.known }}
          <a class="link" routerLink="/sign-in" [queryParams]="{ next: next() }">
            {{ text().signIn.title }}
          </a>
        </p>
      }
    </app-gate>
  `,
})
export default class NewPassword {
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  private readonly session = inject(Session);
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

  protected readonly sendCode = () =>
    this.server.post('/auth/password/code', { email: this.model().email });

  protected readonly replace = async (code: string) => {
    await this.session.resetPassword({ ...this.model(), code });
    await this.router.navigateByUrl(this.next() ?? '/');
  };
}

function typedEmail(): string {
  const state = history.state as { email?: string } | null;
  return state?.email ?? '';
}
