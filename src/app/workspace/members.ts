import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { LucideEllipsis, LucideMail, LucideUserPlus, LucideX } from '@lucide/angular';
import { Dates } from '../language/dates';
import { Language } from '../language/language';
import { Avatar } from '../parts/avatar';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { PageTop } from '../parts/page-top';
import { Section } from '../parts/section';
import { Select } from '../parts/select';
import { Waiting } from '../parts/waiting';
import { load } from '../server/load';
import { Messages } from '../server/messages';
import { Server } from '../server/server';
import { Session } from '../server/session';
import type { Invitation, Member } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { Invite } from './invite';
import { RoleList } from './role-list';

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
      @if (members.hasValue() && roles.roles.hasValue()) {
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
        @if (invitations.hasValue() && invitations.value().length) {
          <app-section [heading]="text().members.invitations">
            <ul class="divide-y divide-line">
              @for (invitation of invitations.value(); track invitation.id) {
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
        } @else if (invitations.error()) {
          <app-waiting [for]="invitations" />
        }
      } @else {
        <app-waiting [for]="[members, roles.roles]" />
      }
    </div>
  `,
})
export default class Members {
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly session = inject(Session);
  private readonly workspaces = inject(Workspaces);
  protected readonly dates = inject(Dates);
  protected readonly language = inject(Language);
  protected readonly roles = inject(RoleList);
  protected readonly text = this.language.text;

  protected readonly mayManage = computed(() => this.workspaces.can('member.manage'));
  protected readonly members = load<Member[]>(() => this.workspaces.path('/members'));
  protected readonly invitations = load<Invitation[]>(() =>
    this.mayManage() ? this.workspaces.path('/invitations') : undefined,
  );

  protected readonly rows = computed(() => {
    const { joined, owner } = this.text().members;
    const members = this.members.hasValue() ? this.members.value() : [];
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

  protected async changeRole(member: Member, id: string) {
    const role = this.roles.find(id) ?? member.role;
    const before = this.members.value();
    this.members.update((members) =>
      members?.map((other) => (other.id === member.id ? { ...other, role } : other)),
    );
    const done = await this.messages.attempt(() =>
      this.server.patch(`${this.workspaces.path('/members')}/${member.id}`, { roleId: id }),
    );
    if (!done) this.members.set(before);
  }

  protected remove({ id, fullName }: Member) {
    const { members, remove } = this.text();
    const question: Question = {
      title: members.removeTitle(fullName),
      details: members.removeText,
      action: remove,
      run: async () => {
        await this.server.delete(`${this.workspaces.path('/members')}/${id}`);
        this.members.reload();
      },
    };
    void this.dialogs.open(Confirm, question);
  }

  protected async invite() {
    await this.dialogs.open(Invite);
    this.invitations.reload();
  }

  protected cancel({ id }: Invitation) {
    void this.messages.attempt(async () => {
      await this.server.delete(`${this.workspaces.path('/invitations')}/${id}`);
      this.invitations.update((invitations) => invitations?.filter((other) => other.id !== id));
    });
  }
}
