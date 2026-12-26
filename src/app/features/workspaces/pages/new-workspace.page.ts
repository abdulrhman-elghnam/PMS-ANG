import { Component, inject, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { Gate } from '@features/auth';
import { Field } from '@shared/components/field.component';
import { Notice } from '@shared/components/notice.component';
import { nameRules, slugOf, slugRules } from '@shared/utils/rules.util';
import { WorkspaceEditor } from '../data-access/workspace-editor.service';

@Component({
  selector: 'app-new-workspace',
  imports: [Field, FormRoot, Gate, Notice, RouterLink],
  template: `
    <app-gate [heading]="text().newWorkspace.title">
      <p class="text-ink-2">{{ text().newWorkspace.text }}</p>
      @if (problem(); as problem) {
        <app-notice role="alert" [message]="problem.message" />
      }
      <form class="flex flex-col gap-5" [formRoot]="fields">
        <app-field
          autocomplete="organization"
          [label]="text().fields.name"
          [field]="fields.name"
          (input)="suggestSlug()"
        />
        <app-field
          type="code"
          [label]="text().fields.slug"
          [help]="text().slugHelp"
          [field]="fields.slug"
        />
        <button type="submit" class="btn btn-large btn-primary" [disabled]="fields().submitting()">
          {{ text().newWorkspace.action }}
        </button>
      </form>
      @if (workspaces.current(); as current) {
        <a class="link self-start" routerLink="/">{{ text().newWorkspace.back(current.name) }}</a>
      } @else {
        <p class="text-ink-2">{{ text().newWorkspace.invited }}</p>
      }
    </app-gate>
  `,
})
export default class NewWorkspacePage {
  private readonly editor = inject(WorkspaceEditor);
  private readonly router = inject(Router);
  protected readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);

  private readonly model = signal({ name: '', slug: '' });
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.name, 100);
      slugRules(path.slug);
    },
    sending(this.problem, this.text, async () => {
      const { slug } = await this.editor.create(this.model());
      await this.router.navigate(['/w', slug, 'projects']);
    }),
  );

  protected suggestSlug() {
    const slug = this.fields.slug();
    if (!slug.dirty()) slug.value.set(slugOf(this.model().name));
  }
}
