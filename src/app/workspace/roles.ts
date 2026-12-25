import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideChevronDown, LucidePlus } from '@lucide/angular';
import { Language } from '../language/language';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { PageTop } from '../parts/page-top';
import { Waiting } from '../parts/waiting';
import { load } from '../server/load';
import { Messages } from '../server/messages';
import { Server } from '../server/server';
import {
  type Member,
  PERMISSIONS,
  type Permission,
  type PermissionInfo,
  type Role,
} from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { NameDialog, type Naming } from './name-dialog';
import { NewRole } from './new-role';
import { RoleList } from './role-list';

const IN_WORKSPACE = PERMISSIONS.slice(0, PERMISSIONS.indexOf('project.view'));

@Component({
  selector: 'app-roles',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, LucideChevronDown, LucidePlus, PageTop, Waiting],
  template: `
    <app-page-top [heading]="text().nav.roles">
      <button actions type="button" class="btn btn-primary" (click)="create()">
        <svg lucidePlus size="20"></svg>
        {{ text().roles.new }}
      </button>
    </app-page-top>
    <div class="page">
      @if (list.roles.hasValue() && list.permissions.hasValue()) {
        <div class="panel relative overflow-x-auto">
          <table class="w-full border-collapse">
            <thead>
              <tr class="h-15">
                <th class="sticky start-0 z-1 min-w-45 bg-panel" scope="col">
                  <span class="sr-only">{{ text().roles.permission }}</span>
                </th>
                @for (column of columns(); track column.role.id) {
                  <th class="w-34 min-w-34 px-1 font-normal" scope="col">
                    @if (column.fixed) {
                      <bdi class="font-medium">{{ column.name }}</bdi>
                    } @else {
                      <button
                        type="button"
                        class="inline-flex max-w-full items-center gap-1 rounded-sm font-medium"
                        [cdkMenuTriggerFor]="options"
                        [cdkMenuTriggerData]="{ role: column.role }"
                      >
                        <bdi class="truncate">{{ column.name }}</bdi>
                        <svg lucideChevronDown size="14" class="shrink-0 text-ink-3"></svg>
                      </button>
                    }
                    @if (column.note) {
                      <span class="block text-xs text-ink-2">{{ column.note }}</span>
                    }
                  </th>
                }
              </tr>
            </thead>
            @for (group of groups(); track group.heading) {
              <tbody class="border-t border-line">
                <tr class="h-8 border-b border-line bg-sunken">
                  <th
                    class="px-4 text-start text-xs font-medium text-ink-2"
                    scope="rowgroup"
                    [attr.colspan]="columns().length + 1"
                  >
                    <span class="sticky start-4">{{ group.heading }}</span>
                  </th>
                </tr>
                @for (permission of group.permissions; track permission.key) {
                  <tr class="h-11.5 not-last:border-b not-last:border-line">
                    <th
                      class="sticky start-0 z-1 bg-panel px-4 py-1.5 text-start font-normal"
                      scope="row"
                    >
                      {{ permission.description }}
                    </th>
                    @for (column of columns(); track column.role.id) {
                      <td class="text-center">
                        <input
                          type="checkbox"
                          class="tick align-middle"
                          [checked]="has(column.role, permission.key)"
                          [disabled]="column.locked || !mayGive(column.role, permission.key)"
                          [attr.aria-label]="permission.description + ': ' + column.name"
                          (change)="toggle(column.role, permission.key)"
                        />
                      </td>
                    }
                  </tr>
                }
              </tbody>
            }
          </table>
        </div>
        @if (unsaved(); as unsaved) {
          <div
            class="sticky bottom-0 flex min-h-15 items-center gap-2 rounded-lg border border-brand bg-panel px-4 py-2 max-md:flex-wrap"
          >
            <p class="min-w-0 flex-1 wrap-anywhere" role="status">{{ unsaved }}</p>
            <button type="button" class="btn btn-quiet ms-auto" (click)="undo()">
              {{ text().undo }}
            </button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">
              {{ text().save }}
            </button>
          </div>
        }
        <ng-template #options let-role="role">
          <div class="menu my-1 min-w-45" cdkMenu>
            <button
              type="button"
              class="menu-item"
              cdkMenuItem
              (cdkMenuItemTriggered)="rename(role)"
            >
              {{ text().rename }}
            </button>
            @if (role.id !== ownerRole()) {
              <button
                type="button"
                class="menu-item text-red-ink"
                cdkMenuItem
                (cdkMenuItemTriggered)="remove(role)"
              >
                {{ text().roles.delete }}
              </button>
            }
          </div>
        </ng-template>
      } @else {
        <app-waiting [for]="[list.roles, list.permissions]" />
      }
    </div>
  `,
})
export default class Roles {
  private readonly dialogs = inject(Dialogs);
  private readonly language = inject(Language);
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);
  private readonly members = load<Member[]>(() => this.workspaces.path('/members'));
  protected readonly list = inject(RoleList);
  protected readonly text = this.language.text;

  private readonly changed = signal<ReadonlyMap<string, readonly Permission[]>>(new Map());
  protected readonly saving = signal(false);

  protected readonly ownerRole = computed(() => {
    const members = this.members.hasValue() ? this.members.value() : [];
    return members.find(({ isOwner }) => isOwner)?.role.id;
  });

  protected readonly columns = computed(() => {
    const { creators, ownerHas } = this.text().roles;
    return this.list.all().map((role) => {
      const forCreators = role.isDefault && role.name === 'Project Lead';
      const forOwner = role.id === this.ownerRole();
      return {
        role,
        name: this.language.role(role.name),
        note: forOwner ? ownerHas : forCreators ? creators : '',
        locked: forOwner,
        fixed: forCreators,
      };
    });
  });

  protected readonly groups = computed(() => {
    const { inProject, inWorkspace } = this.text().roles;
    const all = this.permissions();
    return [
      { heading: inWorkspace, permissions: all.filter(({ key }) => IN_WORKSPACE.includes(key)) },
      { heading: inProject, permissions: all.filter(({ key }) => !IN_WORKSPACE.includes(key)) },
    ];
  });

  protected readonly unsaved = computed(() => {
    const say = this.text().roles;
    const changes = this.list.all().flatMap((role) =>
      this.permissions()
        .filter(({ key }) => this.has(role, key) !== role.permissions.includes(key))
        .map(({ key, description }) =>
          (this.has(role, key) ? say.can : say.cannot)(this.language.role(role.name), description),
        ),
    );
    if (!changes.length) return '';
    return say.unsaved(changes.length > 2 ? say.changes(changes.length) : changes.join(' '));
  });

  protected has(role: Role, permission: Permission): boolean {
    return (this.changed().get(role.id) ?? role.permissions).includes(permission);
  }

  protected mayGive(role: Role, permission: Permission): boolean {
    return role.permissions.includes(permission) || this.workspaces.can(permission);
  }

  protected toggle(role: Role, permission: Permission) {
    const current = this.changed().get(role.id) ?? role.permissions;
    const next = current.includes(permission)
      ? current.filter((other) => other !== permission)
      : [...current, permission];
    this.changed.update((changed) => new Map(changed).set(role.id, next));
  }

  protected undo() {
    this.changed.set(new Map());
  }

  protected async save() {
    this.saving.set(true);
    const saved = await this.messages.attempt(async () => {
      for (const role of this.list.all()) {
        const permissions = this.changed().get(role.id);
        if (!permissions || !this.differs(role, permissions)) continue;
        await this.server.patch(this.pathOf(role), { permissions });
      }
    });
    if (saved) this.messages.note(this.text().saved);
    await this.refresh();
    if (saved) this.undo();
    this.saving.set(false);
  }

  protected async create() {
    await this.dialogs.open(NewRole);
    this.list.roles.reload();
  }

  protected rename(role: Role) {
    const naming: Naming = {
      title: this.text().roles.renameTitle,
      action: this.text().rename,
      name: role.name,
      most: 50,
      run: async (name) => {
        await this.server.patch(this.pathOf(role), { name });
        await this.refresh();
      },
    };
    void this.dialogs.open(NameDialog, naming);
  }

  protected remove(role: Role) {
    const { deleteName, roles } = this.text();
    const question: Question = {
      title: deleteName(this.language.role(role.name)),
      details: roles.deleteText,
      action: roles.delete,
      run: async () => {
        await this.server.delete(this.pathOf(role));
        this.list.roles.reload();
      },
    };
    void this.dialogs.open(Confirm, question);
  }

  private permissions(): PermissionInfo[] {
    return this.list.permissions.hasValue() ? this.list.permissions.value() : [];
  }

  private differs(role: Role, permissions: readonly Permission[]): boolean {
    return (
      permissions.length !== role.permissions.length ||
      permissions.some((permission) => !role.permissions.includes(permission))
    );
  }

  private pathOf(role: Role): string {
    return `${this.workspaces.path('/roles')}/${role.id}`;
  }

  private async refresh() {
    await this.messages.attempt(async () => {
      this.list.roles.set(await this.server.get<Role[]>(`${this.workspaces.path('/roles')}`));
      this.workspaces.details.reload();
      await this.workspaces.reload();
    });
  }
}
