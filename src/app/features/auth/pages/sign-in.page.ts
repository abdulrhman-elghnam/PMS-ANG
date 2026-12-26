import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import { FormRoot, form, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Session } from '@core/auth/session.service';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { Gate } from '../components/gate.component';
import { Google } from '../components/google.component';
import { countdown } from '../utils/countdown.util';

@Component({
  selector: 'app-sign-in',
  imports: [Field, FormRoot, Gate, Google, Notice, RouterLink],
  template: `
    <app-gate [heading]="text().signIn.title">
      @if (problem(); as problem) {
        <app-notice role="alert" [message]="problem.message" />
      } @else if (google(); as reason) {
        <app-notice
          role="alert"
          [message]="reason === 'email' ? text().google.email : text().google.failed"
        />
      } @else if (ended()) {
        <app-notice role="alert" [message]="text().problems.ended" />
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
          autocomplete="current-password"
          [label]="text().fields.password"
          [field]="fields.password"
        />
        <button
          type="submit"
          class="btn btn-large btn-primary"
          [disabled]="fields().submitting() || seconds() > 0"
        >
          {{ seconds() > 0 ? text().signIn.wait(seconds()) : text().signIn.title }}
        </button>
      </form>
      <app-google [next]="next()" />
      <div class="flex flex-col gap-2 text-ink-2">
        <p>
          {{ text().signIn.forgot }}
          <a
            class="link"
            routerLink="/new-password"
            [queryParams]="{ next: next() }"
            [state]="{ email: model().email }"
          >
            {{ text().signIn.reset }}
          </a>
        </p>
        <p>
          {{ text().signIn.isNew }}
          <a class="link" routerLink="/register" [queryParams]="{ next: next() }">
            {{ text().signIn.register }}
          </a>
        </p>
      </div>
    </app-gate>
  `,
})
export default class SignInPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly text = inject(Language).text;

  readonly next = input<string>();
  readonly ended = input<string>();
  readonly google = input<string>();

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly seconds = linkedSignal(() => this.problem()?.wait ?? 0);

  protected readonly model = signal({ email: '', password: '' });
  protected readonly fields = form(
    this.model,
    (path) => {
      required(path.email);
      required(path.password);
    },
    sending(this.problem, this.text, async () => {
      const { email, password } = this.model();
      await this.session.signIn(email.trim(), password);
      await this.router.navigateByUrl(this.next() ?? '/');
    }),
  );

  constructor() {
    countdown(this.seconds);
  }
}
