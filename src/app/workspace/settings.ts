import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { LucideCrown } from '@lucide/angular';
import { Language } from '../language/language';
import { About } from '../parts/about';
import { Avatar } from '../parts/avatar';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { Field } from '../parts/field';
import { Notice } from '../parts/notice';
import { PageTop } from '../parts/page-top';
import { nameRules, slugRules } from '../parts/rules';
import { Select } from '../parts/select';
import { Waiting } from '../parts/waiting';
import { load } from '../server/load';
import { Messages } from '../server/messages';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Server } from '../server/server';
import { Session } from '../server/session';
import type { Member } from '../server/types';
import { Workspaces } from '../shell/workspaces';

@Component({
  selector: 'app-workspace-settings',
  imports: [About, Avatar, Field, FormRoot, LucideCrown, Notice, PageTop, Select, Waiting],
  template: `
    <app-page-top [heading]="text().workspaceSettings.title" />
    <div class="page gap-7">
      <app-about
        [heading]="text().workspaceSettings.workspace"
        [details]="text().workspaceSettings.workspaceText"
      >
        <form class="flex w-full flex-col gap-4" [formRoot]="fields">
          <app-field [label]="text().fields.name" [field]="fields.name" />
          <app-field
            type="code"
            [label]="text().fields.slug"
            [help]="text().slugHelp"
            [field]="fields.slug"
          />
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
      @if (isOwner()) {
        <app-about
          [heading]="text().workspaceSettings.owner"
          [details]="text().workspaceSettings.ownerText"
        >
          @if (heir(); as heir) {
            <app-select
              class="w-full"
              [heading]="text().workspaceSettings.newOwner"
              [choices]="choices()"
              [(value)]="chosen"
            >
              <app-avatar [person]="heir" />
            </app-select>
            <button type="button" class="btn btn-secondary" (click)="transfer(heir)">
              <svg lucideCrown size="20"></svg>
              {{ text().workspaceSettings.transfer }}
            </button>
          } @else if (members.hasValue()) {
            <p class="text-ink-2">{{ text().workspaceSettings.nobodyElse }}</p>
          } @else {
            <app-waiting [for]="members" />
          }
        </app-about>
        <app-about
          [heading]="text().workspaceSettings.delete"
          [details]="text().workspaceSettings.deleteText"
        >
          <button type="button" class="btn btn-danger" (click)="remove()">
            {{ text().workspaceSettings.deleteWorkspace }}
          </button>
        </app-about>
      }
    </div>
  `,
})
export default class WorkspaceSettings {
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  private readonly session = inject(Session);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  protected readonly isOwner = computed(
    () => this.workspaces.current()?.ownerId === this.session.me()?.id,
  );
  protected readonly members = load<Member[]>(() =>
    this.isOwner() ? this.workspaces.path('/members') : undefined,
  );
  private readonly others = computed(() => {
    const members = this.members.hasValue() ? this.members.value() : [];
    return members.filter(({ isOwner }) => !isOwner);
  });
  protected readonly choices = computed(() =>
    this.others().map(({ id, fullName }) => ({ value: id, text: fullName })),
  );
  protected readonly chosen = linkedSignal(() => this.others().at(0)?.id ?? '');
  protected readonly heir = computed(() => this.others().find(({ id }) => id === this.chosen()));

  protected readonly problem = signal<Problem | undefined>(undefined);
  private readonly model = linkedSignal(() => {
    const { name = '', slug = '' } = this.workspaces.current() ?? {};
    return { name, slug };
  });
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.name, 100);
      slugRules(path.slug);
    },
    sending(this.problem, this.text, async () => {
      const { name, slug } = this.model();
      await this.server.patch(`${this.workspaces.path()}`, { name, slug });
      await this.workspaces.reload();
      this.workspaces.enter(slug);
      await this.router.navigate(['/w', slug, 'settings'], { replaceUrl: true });
      this.messages.note(this.text().saved);
    }),
  );

  protected transfer({ id, fullName }: Member) {
    const { workspaceSettings } = this.text();
    const question: Question = {
      title: workspaceSettings.transferTitle(fullName),
      details: workspaceSettings.transferText,
      action: workspaceSettings.transfer,
      run: async () => {
        await this.server.put(`${this.workspaces.path('/owner')}`, { userId: id });
        await this.workspaces.reload();
      },
    };
    void this.dialogs.open(Confirm, question);
  }

  protected async remove() {
    const { deleteName, workspaceSettings } = this.text();
    const { name = '', slug } = this.workspaces.current() ?? {};
    const question: Question = {
      title: deleteName(name),
      details: workspaceSettings.deleteText,
      action: workspaceSettings.deleteWorkspace,
      word: slug,
      run: async () => {
        await this.server.delete(`${this.workspaces.path()}`);
        await this.workspaces.reload();
      },
    };
    if (await this.dialogs.open(Confirm, question)) {
      await this.router.navigateByUrl(this.workspaces.current() ? '/' : '/new-workspace');
    }
  }
}
