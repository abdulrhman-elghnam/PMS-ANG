import { Component, inject, signal } from '@angular/core';
import { FormRoot, form, required } from '@angular/forms/signals';
import { Session } from '@core/auth/session.service';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { newPasswordRules } from '@shared/utils/rules.util';

const EMPTY = { currentPassword: '', newPassword: '' };

@Component({
  selector: 'app-password',
  imports: [Field, FormRoot, Notice],
  host: { class: 'block w-full' },
  template: `
    <form class="flex flex-col gap-4" [formRoot]="fields">
      <app-field
        type="password"
        autocomplete="current-password"
        [label]="text().fields.currentPassword"
        [field]="fields.currentPassword"
      />
      <app-field
        type="password"
        autocomplete="new-password"
        [label]="text().fields.newPassword"
        [help]="text().passwordHelp"
        [field]="fields.newPassword"
      />
      @if (problem(); as problem) {
        <app-notice role="alert" [message]="problem.message" />
      }
      <button type="submit" class="btn btn-secondary self-start" [disabled]="fields().submitting()">
        {{ text().profile.changePassword }}
      </button>
    </form>
  `,
})
export class Password {
  private readonly messages = inject(Messages);
  private readonly session = inject(Session);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  private readonly model = signal(EMPTY);
  protected readonly fields = form(
    this.model,
    (path) => {
      required(path.currentPassword);
      newPasswordRules(path.newPassword);
    },
    sending(this.problem, this.text, async () => {
      const { currentPassword, newPassword } = this.model();
      await this.session.changePassword(currentPassword, newPassword);
      this.fields().reset(EMPTY);
      this.messages.note(this.text().profile.passwordChanged);
    }),
  );
}
