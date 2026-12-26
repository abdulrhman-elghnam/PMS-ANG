import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { LucideCopy } from '@lucide/angular';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Links } from '@core/ui/links.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { RoleList } from '@features/roles';
import { DialogActions } from '@shared/components/dialog-actions.component';
import { DialogFrame } from '@shared/components/dialog-frame.component';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { Select } from '@shared/components/select.component';
import { emailRules } from '@shared/utils/rules.util';
import type { Invitations } from '../data-access/invitations.service';
import type { SentInvitation } from '../models/invitation.model';

@Component({
  selector: 'app-invite',
  imports: [DialogActions, DialogFrame, Field, FormField, FormRoot, LucideCopy, Notice, Select],
  template: `
    @if (sent(); as invitation) {
      <app-dialog [heading]="invitation.emailed ? text().members.sent : text().members.created">
        <div class="flex flex-col gap-4">
          <app-notice
            role="status"
            [kind]="invitation.emailed ? 'note' : 'problem'"
            [message]="
              invitation.emailed
                ? text().members.emailed(invitation.email)
                : text().members.notEmailed
            "
          />
          <p class="text-ink-2">
            {{
              invitation.emailed ? text().members.passOn(until()) : text().members.onlyNow(until())
            }}
          </p>
          <div
            class="flex h-11 items-center gap-2 rounded-lg border border-edge bg-sunken ps-3 pe-1"
          >
            <input
              #address
              class="min-w-0 flex-1 bg-transparent"
              dir="ltr"
              readonly
              [attr.aria-label]="text().members.link"
              [value]="link()"
              (focus)="address.select()"
            />
            <button type="button" class="btn btn-quiet" data-focus (click)="links.copy(link())">
              <svg lucideCopy size="20"></svg>
              {{ text().copy }}
            </button>
          </div>
          <div class="flex justify-end pt-2">
            <button type="button" class="btn btn-primary" (click)="ref.close()">
              {{ text().done }}
            </button>
          </div>
        </div>
      </app-dialog>
    } @else {
      <app-dialog [heading]="text().members.invite">
        <form class="flex flex-col gap-4" [formRoot]="fields">
          <app-field type="email" [label]="text().fields.email" [field]="fields.email" />
          <app-select
            [heading]="text().fields.role"
            [choices]="choices()"
            [help]="help()"
            [formField]="fields.roleId"
          />
          <app-dialog-actions
            [action]="text().members.send"
            [problem]="problem()"
            [busy]="fields().submitting()"
          />
        </form>
      </app-dialog>
    }
  `,
})
export class Invite {
  private readonly dates = inject(Dates);
  private readonly invitations = inject<Invitations>(DIALOG_DATA);
  private readonly roles = inject(RoleList);
  private readonly workspaces = inject(Workspaces);
  protected readonly links = inject(Links);
  protected readonly ref = inject(DialogRef);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly sent = signal<SentInvitation | undefined>(undefined);
  protected readonly until = computed(() => this.dates.full(this.sent()?.expiresAt ?? ''));
  protected readonly link = computed(() => this.links.full(`invitation#${this.sent()?.token}`));

  private readonly givable = computed(() =>
    this.roles.givable((permission) => this.workspaces.can(permission)),
  );
  protected readonly choices = computed(() => this.roles.choices(this.givable()));

  private readonly model = linkedSignal(() => {
    const roles = this.givable();
    const usual = roles.find(({ isDefault, name }) => isDefault && name === 'Member');
    return { email: '', roleId: (usual ?? roles[0])?.id ?? '' };
  });
  protected readonly help = computed(() => {
    const role = this.roles.find(this.model().roleId);
    return (role?.isDefault && this.text().members.help[role.name]) || '';
  });
  protected readonly fields = form(
    this.model,
    (path) => emailRules(path.email),
    sending(this.problem, this.text, async () => {
      this.sent.set(await this.invitations.send(this.model()));
    }),
  );
}
