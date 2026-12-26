import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { Session } from '@core/auth/session.service';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { type Code, Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import { About } from '@shared/components/about.component';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { PageTop } from '@shared/components/page-top.component';
import { nameRules } from '@shared/utils/rules.util';
import { Password } from '../components/password.component';
import { Picture } from '../components/picture.component';
import { Account } from '../data-access/account.service';

const LANGUAGES: { code: Code; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'العربية' },
];

@Component({
  selector: 'app-profile',
  imports: [About, Field, FormRoot, Notice, PageTop, Password, Picture, RouterLink],
  template: `
    <app-page-top [heading]="text().profile.title" />
    <div class="page gap-7">
      <app-about [heading]="text().profile.picture" [details]="text().profile.pictureText">
        <app-picture />
      </app-about>
      <app-about [heading]="text().profile.name" [details]="text().profile.nameText">
        <form class="flex w-full flex-col gap-4" [formRoot]="fields">
          <app-field
            autocomplete="name"
            [label]="text().fields.fullName"
            [field]="fields.fullName"
          />
          <div>
            <p class="mb-1.5 font-medium">{{ text().fields.email }}</p>
            <p class="wrap-anywhere">
              <bdi>{{ session.me()?.email }}</bdi>
            </p>
          </div>
          @if (problem(); as problem) {
            <app-notice role="alert" [message]="problem.message" />
          }
          <button
            type="submit"
            class="btn btn-primary self-start"
            [disabled]="fields().submitting()"
          >
            {{ text().save }}
          </button>
        </form>
      </app-about>
      @if (session.me(); as me) {
        <app-about
          [heading]="text().profile.password"
          [details]="me.hasPassword ? text().profile.passwordText : text().profile.noPassword"
        >
          @if (me.hasPassword) {
            <app-password />
          } @else {
            <a
              class="btn btn-secondary"
              routerLink="/new-password"
              [queryParams]="{ next: '/profile' }"
              [state]="{ email: me.email }"
            >
              {{ text().profile.setPassword }}
            </a>
          }
        </app-about>
      }
      <app-about [heading]="text().profile.language" [details]="text().profile.languageText">
        <fieldset class="flex gap-0.5 rounded-lg border border-edge bg-panel p-0.75">
          <legend class="sr-only">{{ text().profile.language }}</legend>
          @for (choice of LANGUAGES; track choice.code) {
            <label
              class="flex h-8 items-center rounded-md px-4 text-ink-2 outline-brand has-checked:bg-brand has-checked:font-medium has-checked:text-on-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
              [lang]="choice.code"
            >
              <input
                type="radio"
                name="language"
                class="sr-only"
                [value]="choice.code"
                [checked]="language.code() === choice.code"
                (change)="language.change(choice.code)"
              />
              {{ choice.name }}
            </label>
          }
        </fieldset>
      </app-about>
    </div>
  `,
})
export default class ProfilePage {
  private readonly account = inject(Account);
  private readonly messages = inject(Messages);
  protected readonly language = inject(Language);
  protected readonly session = inject(Session);
  protected readonly text = this.language.text;
  protected readonly LANGUAGES = LANGUAGES;

  protected readonly problem = signal<Problem | undefined>(undefined);
  private readonly savedName = computed(() => this.session.me()?.fullName ?? '');
  private readonly model = linkedSignal(() => ({ fullName: this.savedName() }));
  protected readonly fields = form(
    this.model,
    (path) => nameRules(path.fullName, 100),
    sending(this.problem, this.text, async () => {
      await this.account.rename(this.model().fullName);
      this.messages.note(this.text().saved);
    }),
  );
}
