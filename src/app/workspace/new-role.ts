import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormRoot, form } from '@angular/forms/signals';
import { Language } from '../language/language';
import { DialogActions, DialogFrame } from '../parts/dialog';
import { Field } from '../parts/field';
import { nameRules } from '../parts/rules';
import type { Problem } from '../server/problem';
import { sending } from '../server/send';
import { Server } from '../server/server';
import type { Permission } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { RoleList } from './role-list';

@Component({
  selector: 'app-new-role',
  imports: [DialogActions, DialogFrame, Field, FormRoot],
  template: `
    <app-dialog [heading]="text().roles.new">
      <form class="flex flex-col gap-4" [formRoot]="fields">
        <app-field [label]="text().fields.name" [field]="fields.name" />
        <fieldset>
          <legend class="mb-1 font-medium">{{ text().roles.question }}</legend>
          @for (permission of permissions(); track permission.key) {
            <label class="flex min-h-8 items-center gap-2.5 py-1">
              <input
                type="checkbox"
                class="tick"
                [checked]="chosen().includes(permission.key)"
                (change)="toggle(permission.key)"
              />
              {{ permission.description }}
            </label>
          }
        </fieldset>
        <app-dialog-actions
          [action]="text().roles.action"
          [problem]="problem()"
          [busy]="fields().submitting()"
        />
      </form>
    </app-dialog>
  `,
})
export class NewRole {
  private readonly list = inject(RoleList);
  private readonly ref = inject(DialogRef);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);
  protected readonly text = inject(Language).text;

  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly chosen = signal<readonly Permission[]>(['project.view']);
  protected readonly permissions = computed(() => {
    const { permissions } = this.list;
    const all = permissions.hasValue() ? permissions.value() : [];
    return all.filter(({ key }) => this.workspaces.can(key));
  });

  private readonly model = signal({ name: '' });
  protected readonly fields = form(
    this.model,
    (path) => nameRules(path.name, 50),
    sending(this.problem, this.text, async () => {
      await this.server.post(`${this.workspaces.path('/roles')}`, {
        ...this.model(),
        permissions: this.chosen(),
      });
      this.ref.close();
    }),
  );

  protected toggle(permission: Permission) {
    this.chosen.update((chosen) =>
      chosen.includes(permission)
        ? chosen.filter((other) => other !== permission)
        : [...chosen, permission],
    );
  }
}
