import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormRoot, form, maxLength } from '@angular/forms/signals';
import { Router } from '@angular/router';
import type { Problem } from '@core/http/problem.util';
import { sending } from '@core/http/send.util';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { DialogActions } from '@shared/components/dialog-actions.component';
import { DialogFrame } from '@shared/components/dialog-frame.component';
import { Field } from '@shared/components/field.component';
import { nameRules, projectKeyOf, projectKeyRules } from '@shared/utils/rules.util';
import { Projects } from '../data-access/projects.service';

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
  private readonly projects = inject(Projects);
  private readonly ref = inject(DialogRef);
  private readonly router = inject(Router);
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
      const { key } = await this.projects.create(this.model());
      this.ref.close();
      await this.router.navigate(this.workspaces.link(key));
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
