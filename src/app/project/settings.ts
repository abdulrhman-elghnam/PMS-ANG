import { Component, inject, linkedSignal, signal, untracked } from '@angular/core';
import { FormRoot, form, maxLength } from '@angular/forms/signals';
import { LucideArchive, LucideArchiveRestore } from '@lucide/angular';
import { Language } from '../language/language';
import { About } from '../parts/about';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { Field } from '../parts/field';
import { Notice } from '../parts/notice';
import { nameRules, projectKeyRules } from '../parts/rules';
import { Waiting } from '../parts/waiting';
import { Messages } from '../server/messages';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Server } from '../server/server';
import { Columns } from './columns';
import { CurrentProject } from './current-project';
import { Tasks } from './tasks';

@Component({
  selector: 'app-project-settings',
  imports: [About, Columns, Field, FormRoot, LucideArchive, LucideArchiveRestore, Notice, Waiting],
  template: `
    <div class="page gap-7">
      @if (current.can('project.manage')) {
        <app-about
          [heading]="text().projectSettings.project"
          [details]="text().projectSettings.projectText"
        >
          <form class="flex w-full flex-col gap-4" [formRoot]="fields">
            <div class="flex items-start gap-4">
              <app-field [label]="text().fields.name" [field]="fields.name" />
              <app-field
                class="max-w-35"
                type="code"
                [label]="text().fields.key"
                [field]="fields.key"
                (input)="raiseKey()"
              />
            </div>
            <app-field
              [label]="text().fields.description"
              [placeholder]="text().projects.hint"
              [rows]="2"
              [field]="fields.description"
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
        <app-about
          [heading]="text().projectSettings.columns"
          [details]="text().projectSettings.columnsText"
        >
          <app-columns />
        </app-about>
        <app-about
          [heading]="text().projectSettings.end"
          [details]="text().projectSettings.endText"
        >
          <div class="flex flex-wrap gap-3">
            @if (current.project()?.archivedAt) {
              <button type="button" class="btn btn-secondary" (click)="archive(false)">
                <svg lucideArchiveRestore size="20"></svg>
                {{ text().project.bringBack }}
              </button>
            } @else {
              <button type="button" class="btn btn-secondary" (click)="archive(true)">
                <svg lucideArchive size="20"></svg>
                {{ text().projectSettings.archive }}
              </button>
            }
            <button type="button" class="btn btn-danger" (click)="remove()">
              {{ text().projectSettings.deleteProject }}
            </button>
          </div>
        </app-about>
      } @else if (current.details.hasValue()) {
        <p class="text-ink-2">{{ text().problems.missing }}</p>
      } @else {
        <app-waiting [for]="current.details" />
      }
    </div>
  `,
})
export default class ProjectSettings {
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly tasks = inject(Tasks);
  protected readonly current = inject(CurrentProject);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  private readonly model = linkedSignal({
    source: this.current.id,
    computation: () => {
      const { name = '', key = '', description = '' } = untracked(this.current.project) ?? {};
      return { name, key, description };
    },
  });
  protected readonly fields = form(
    this.model,
    (path) => {
      nameRules(path.name, 100);
      projectKeyRules(path.key);
      maxLength(path.description, 10_000);
    },
    sending(this.problem, this.text, async () => {
      await this.server.patch(`${this.current.path()}`, this.model());
      this.current.reload();
      this.tasks.refresh();
      this.messages.note(this.text().saved);
    }),
  );

  protected raiseKey() {
    this.fields.key().value.update((key) => key.toUpperCase());
  }

  protected archive(archived: boolean) {
    void this.messages.attempt(async () => {
      await this.server.patch(`${this.current.path()}`, { archived });
      this.current.reload();
    });
  }

  protected async remove() {
    const { deleteName, projectSettings } = this.text();
    const { key, name = '' } = this.current.project() ?? {};
    const question: Question = {
      title: deleteName(name),
      details: projectSettings.deleteProjectText(this.tasks.cards().length),
      action: projectSettings.deleteProject,
      word: key,
      run: () => this.server.delete(`${this.current.path()}`),
    };
    if (await this.dialogs.open(Confirm, question)) await this.current.leave();
  }
}
