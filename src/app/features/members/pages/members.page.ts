import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { LucideEllipsis, LucideMail, LucideUserPlus, LucideX } from '@lucide/angular';
import { Session } from '@core/auth/session.service';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import type { Member } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import { type Invitation, Invitations, Invite } from '@features/invitations';
import { RoleList } from '@features/roles';
import { Avatar } from '@shared/components/avatar.component';
import { Confirm, type Question } from '@shared/components/confirm.component';
import { PageTop } from '@shared/components/page-top.component';
import { Section } from '@shared/components/section.component';
import { Select } from '@shared/components/select.component';
import { Waiting } from '@shared/components/waiting.component';
import { Members } from '../data-access/members.service';

@Component({
  selector: 'app-members',
  imports: [
    Avatar,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    LucideEllipsis,
    LucideMail,
    LucideUserPlus,
    LucideX,
    PageTop,
    Section,
    Select,
    Waiting,
  ],
  providers: [Invitations, Members],
  template: `
    <app-page-top [heading]="text().nav.people">
      @if (mayManage()) {
        <button actions type="button" class="btn btn-primary" (click)="invite()">
          <svg lucideUserPlus size="20"></svg>
          {{ text().members.invite }}
        </button>
      }
    </app-page-top>
    <div class="page">
      @if (members.all.hasValue() && roles.roles.hasValue()) {
        <app-section [heading]="text().members.members">
          <ul class="divide-y divide-line">
            @for (row of rows(); track row.member.id) {
              <li class="person-row">
                <app-avatar size="m" [person]="row.member" />
                <div class="min-w-0 flex-1">
                  <p class="one-line font-medium">
                    <bdi>{{ row.member.fullName }}</bdi>
                  </p>
                  <p class="one-line text-xs text-ink-2">
                    <bdi>{{ row.member.email }}</bdi>
                  </p>
                </div>
                <span class="w-57.5 shrink-0 text-xs text-ink-2 max-lg:hidden">{{ row.note }}</span>
                <app-select
                  kind="small"
                  [value]="row.member.role.id"
                  [choices]="row.choices"
                  [locked]="row.locked"
                  [label]="text().access.roleOf(row.member.fullName)"
                  (chosen)="changeRole(row.member, $event)"
                />
                @if (row.locked) {
                  <span class="w-8 shrink-0"></span>
                } @else {
                  <button
                    type="button"
                    class="btn-icon"
                    [attr.aria-label]="text().optionsFor(row.member.fullName)"
                    [cdkMenuTriggerFor]="options"
                    [cdkMenuTriggerData]="{ member: row.member }"
                  >
                    <svg lucideEllipsis size="20"></svg>
                  </button>
                }
              </li>
            }
          </ul>
        </app-section>
        <ng-template #options let-member="member">
          <div class="menu my-1" cdkMenu>
            <button
              type="button"
              class="menu-item text-red-ink"
              cdkMenuItem
              (cdkMenuItemTriggered)="remove(member)"
            >
              {{ text().members.remove }}
            </button>
          </div>
        </ng-template>
        @if (invitations.open.hasValue() && invitations.open.value().length) {
          <app-section [heading]="text().members.invitations">
            <ul class="divide-y divide-line">
              @for (invitation of invitations.open.value(); track invitation.id) {
                <li class="person-row">
                  <span class="tile"><svg lucideMail size="18"></svg></span>
                  <div class="min-w-0 flex-1">
                    <p class="one-line font-medium">
                      <bdi>{{ invitation.email }}</bdi>
                    </p>
                    <p class="truncate text-xs text-ink-2">
                      {{
                        text().members.invitedBy(invitation.invitedBy?.fullName ?? text().someone)
                      }}
                    </p>
                  </div>
                  <span class="w-57.5 shrink-0 text-xs text-ink-2 max-lg:hidden">
                    {{ text().members.until(dates.full(invitation.expiresAt)) }}
                  </span>
                  <span class="one-line w-35 shrink-0 px-2.5 text-ink-2 max-md:w-auto">
                    <bdi>{{ language.role(invitation.role.name) }}</bdi>
                  </span>
                  <button
                    type="button"
                    class="btn-icon"
                    [attr.aria-label]="text().members.cancelInvitation(invitation.email)"
                    (click)="cancel(invitation)"
                  >
                    <svg lucideX size="20"></svg>
                  </button>
                </li>
              }
            </ul>
          </app-section>
        } @else if (invitations.open.error()) {
          <app-waiting [for]="invitations.open" />
        }
      } @else {
        <app-waiting [for]="[members.all, roles.roles]" />
      }
    </div>
  `,
})
export default class MembersPage {
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly session = inject(Session);
  private readonly workspaces = inject(Workspaces);
  protected readonly dates = inject(Dates);
  protected readonly invitations = inject(Invitations);
  protected readonly language = inject(Language);
  protected readonly members = inject(Members);
  protected readonly roles = inject(RoleList);
  protected readonly text = this.language.text;

  protected readonly mayManage = computed(() => this.workspaces.can('member.manage'));

  protected readonly rows = computed(() => {
    const { joined, owner } = this.text().members;
    const { all } = this.members;
    const members = all.hasValue() ? all.value() : [];
    return members.map((member) => {
      const { id, isOwner, joinedAt, role } = member;
      const day = this.dates.full(joinedAt);
      const locked = !this.mayManage() || isOwner || id === this.session.me()?.id;
      const roles = this.roles.givable((permission) => this.workspaces.can(permission), role.id);
      const choices = this.roles.choices(roles.length && !locked ? roles : []);
      return {
        member,
        locked,
        note: isOwner ? owner(day) : joined(day),
        choices: choices.length
          ? choices
          : [{ value: role.id, text: this.language.role(role.name) }],
      };
    });
  });

  protected changeRole(member: Member, id: string) {
    const role = this.roles.find(id);
    if (role) void this.messages.attempt(() => this.members.changeRole(member, role));
  }

  protected remove(member: Member) {
    const { members, remove } = this.text();
    const question: Question = {
      title: members.removeTitle(member.fullName),
      details: members.removeText,
      action: remove,
      run: () => this.members.remove(member),
    };
    void this.dialogs.open(Confirm, question);
  }

  protected async invite() {
    await this.dialogs.open(Invite, this.invitations);
    this.invitations.open.reload();
  }

  protected cancel({ id }: Invitation) {
    void this.messages.attempt(() => this.invitations.cancel(id));
  }
}
