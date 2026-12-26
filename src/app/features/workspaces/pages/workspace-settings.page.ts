import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { LucideCrown } from '@lucide/angular';
import { Session } from '@core/auth/session.service';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import { loadMembers } from '@core/workspace/members.util';
import type { Member } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import { About } from '@shared/components/about.component';
import { Avatar } from '@shared/components/avatar.component';
import { Confirm, type Question } from '@shared/components/confirm.component';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { PageTop } from '@shared/components/page-top.component';
import { Select } from '@shared/components/select.component';
import { Waiting } from '@shared/components/waiting.component';
import { nameRules, slugRules } from '@shared/utils/rules.util';
import { WorkspaceEditor } from '../data-access/workspace-editor.service';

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
export default class WorkspaceSettingsPage {
  private readonly dialogs = inject(Dialogs);
  private readonly editor = inject(WorkspaceEditor);
  private readonly messages = inject(Messages);
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  protected readonly isOwner = computed(
    () => this.workspaces.current()?.ownerId === this.session.me()?.id,
  );
  protected readonly members = loadMembers(this.isOwner);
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
      const changes = this.model();
      await this.editor.change(changes);
      await this.router.navigate(['/w', changes.slug, 'settings'], { replaceUrl: true });
      this.messages.note(this.text().saved);
    }),
  );

  protected transfer(heir: Member) {
    const { workspaceSettings } = this.text();
    const question: Question = {
      title: workspaceSettings.transferTitle(heir.fullName),
      details: workspaceSettings.transferText,
      action: workspaceSettings.transfer,
      run: () => this.editor.giveTo(heir),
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
      run: () => this.editor.remove(),
    };
    if (await this.dialogs.open(Confirm, question)) {
      await this.router.navigateByUrl(this.workspaces.current() ? '/' : '/new-workspace');
    }
  }
}
