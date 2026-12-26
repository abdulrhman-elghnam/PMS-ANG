import { Component, inject, input, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Session } from '@core/auth/session.service';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { emailRules, nameRules, newPasswordRules } from '@shared/utils/rules.util';
import { CodeStep } from '../components/code-step.component';
import { Gate } from '../components/gate.component';
import { Google } from '../components/google.component';

@Component({
  selector: 'app-register',
  imports: [CodeStep, Field, FormRoot, Gate, Google, Notice, RouterLink],
  template: `
    <app-gate [heading]="codeSent() ? text().code.title : text().register.title">
      @if (codeSent()) {
        <app-code-step
          [email]="model().email"
          [send]="sendCode"
          [finish]="create"
          (back)="codeSent.set(false)"
        />
      } @else {
        @if (problem(); as problem) {
          <app-notice role="alert" [message]="problem.message" />
        }
        <form class="flex flex-col gap-5" [formRoot]="fields">
          <app-field
            autocomplete="name"
            [label]="text().fields.fullName"
            [field]="fields.fullName"
          />
          <app-field
            type="email"
            autocomplete="username"
            [label]="text().fields.email"
            [field]="fields.email"
          />
          <app-field
            type="password"
            autocomplete="new-password"
            [label]="text().fields.password"
            [help]="text().passwordHelp"
            [field]="fields.password"
          />
          <button
            type="submit"
            class="btn btn-large btn-primary"
            [disabled]="fields().submitting()"
          >
            {{ text().register.action }}
          </button>
        </form>
        <app-google [next]="next()" />
        <p class="text-ink-2">
          {{ text().register.known }}
          <a class="link" routerLink="/sign-in" [queryParams]="{ next: next() }">
            {{ text().signIn.title }}
          </a>
        </p>
      }
    </app-gate>
  `,
})
export default class RegisterPage {
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  protected readonly text = inject(Language).text;

  readonly next = input<string>();

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly codeSent = signal(false);

  protected readonly model = signal({ fullName: '', email: '', password: '' });
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.fullName, 100);
      emailRules(path.email);
      newPasswordRules(path.password);
    },
    sending(this.problem, this.text, async () => {
      await this.sendCode();
      this.codeSent.set(true);
    }),
  );

  protected readonly sendCode = () => this.session.sendRegisterCode(this.model().email);

  protected readonly create = async (code: string) => {
    await this.session.register({ ...this.model(), code });
    await this.router.navigateByUrl(this.next() ?? '/');
  };
}
