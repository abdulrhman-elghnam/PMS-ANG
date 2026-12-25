import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormRoot, form, maxLength } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Language } from '../language/language';
import { DialogActions, DialogFrame } from '../parts/dialog';
import { Field } from '../parts/field';
import { nameRules, projectKeyOf, projectKeyRules } from '../parts/rules';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Server } from '../server/server';
import type { Project } from '../server/types';
import { Workspaces } from '../shell/workspaces';

@Component({
  selector: 'app-new-project',
  imports: [DialogActions, DialogFrame, Field, FormRoot],
  template: `
    <app-dialog [heading]="text().projects.new">
      <form class="flex flex-col gap-4" [formRoot]="fields">
        <app-field [label]="text().fields.name" [field]="fields.name" (input)="suggestKey()" />
        <app-field
          type="code"
          [label]="text().fields.key"
          [help]="text().projects.keyExample(example())"
          [field]="fields.key"
          (input)="raiseKey()"
        />
        <app-field
          [label]="text().fields.description"
          [placeholder]="text().projects.hint"
          [rows]="3"
          [field]="fields.description"
        />
        <app-dialog-actions
          [action]="text().projects.action"
          [problem]="problem()"
          [busy]="fields().submitting()"
        />
      </form>
    </app-dialog>
  `,
})
export class NewProject {
  private readonly ref = inject(DialogRef);
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  private readonly model = signal({ name: '', key: '', description: '' });
  protected readonly example = computed(() => this.model().key || 'SHOP');
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.name, 100);
      projectKeyRules(path.key);
      maxLength(path.description, 10_000);
    },
    sending(this.problem, this.text, async () => {
      const project = await this.server.post<Project>(
        `${this.workspaces.path('/projects')}`,
        this.model(),
      );
      this.workspaces.projects.reload();
      this.ref.close();
      await this.router.navigate(this.workspaces.link(project.key));
    }),
  );

  protected suggestKey() {
    const key = this.fields.key();
    if (!key.dirty()) key.value.set(projectKeyOf(this.model().name));
  }

  protected raiseKey() {
    this.fields.key().value.update((key) => key.toUpperCase());
  }
}
