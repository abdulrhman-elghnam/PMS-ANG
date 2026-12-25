import { Component, inject, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Language } from '../language/language';
import { Field } from '../parts/field';
import { Notice } from '../parts/notice';
import { nameRules, slugOf, slugRules } from '../parts/rules';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Server } from '../server/server';
import type { Workspace } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { Gate } from './gate';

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
export default class NewWorkspace {
  private readonly server = inject(Server);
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
      const { slug } = await this.server.post<Workspace>('/workspaces', this.model());
      await this.workspaces.reload();
      this.workspaces.enter(slug);
      await this.router.navigate(['/w', slug, 'projects']);
    }),
  );

  protected suggestSlug() {
    const slug = this.fields.slug();
    if (!slug.dirty()) slug.value.set(slugOf(this.model().name));
  }
}
