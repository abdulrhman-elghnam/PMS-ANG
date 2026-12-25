import { Component, inject, input, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Language } from '../language/language';
import { Field } from '../parts/field';
import { Notice } from '../parts/notice';
import { emailRules, nameRules, newPasswordRules } from '../parts/rules';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Session } from '../server/session';
import { Gate } from './gate';

@Component({
  selector: 'app-register',
  imports: [Field, FormRoot, Gate, Notice, RouterLink],
  template: `
    <app-gate [heading]="text().register.title">
      @if (problem(); as problem) {
        <app-notice
          role="alert"
          [message]="problem.message"
          [action]="problem.status === 409 ? text().signIn.title : undefined"
          (act)="goToSignIn()"
        />
      }
      <form class="flex flex-col gap-5" [formRoot]="fields">
        <app-field autocomplete="name" [label]="text().fields.fullName" [field]="fields.fullName" />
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
        <button type="submit" class="btn btn-large btn-primary" [disabled]="fields().submitting()">
          {{ text().register.action }}
        </button>
      </form>
      <p class="text-ink-2">
        {{ text().register.known }}
        <a class="link" routerLink="/sign-in" [queryParams]="{ next: next() }">
          {{ text().signIn.title }}
        </a>
      </p>
    </app-gate>
  `,
})
export default class Register {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly text = inject(Language).text;

  readonly next = input<string>();

  protected readonly problem = signal<Problem | undefined>(undefined);

  private readonly model = signal({ fullName: '', email: '', password: '' });
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.fullName, 100);
      emailRules(path.email);
      newPasswordRules(path.password);
    },
    sending(this.problem, this.text, async () => {
      const { fullName, email, password } = this.model();
      await this.session.register(fullName, email, password);
      await this.router.navigateByUrl(this.next() ?? '/');
    }),
  );

  protected goToSignIn() {
    void this.router.navigate(['/sign-in'], { queryParams: { next: this.next() } });
  }
}
