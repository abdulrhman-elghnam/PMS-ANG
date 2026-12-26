import { Service, computed, inject, resource } from '@angular/core';
import { load } from '@core/http/load.util';
import { Server } from '@core/http/server.service';
import { Language } from '@core/language/language.service';
import { PERMISSIONS, type Permission } from '@core/workspace/permission.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import type { Choice } from '@shared/components/select.component';
import type { PermissionInfo, Role } from '../models/role.model';

const DEFAULT_ROLES = ['Admin', 'Member', 'Project Lead', 'Contributor', 'Viewer'];

@Service()
export class RoleList {
  private readonly language = inject(Language);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly roles = load<Role[]>(() => this.workspaces.path('/roles'));
  readonly permissions = resource({
    params: () => this.language.code(),
    loader: async () =>
      inOrder(await this.server.get<PermissionInfo[]>('/permissions'), ({ key }) =>
        PERMISSIONS.indexOf(key),
      ),
  });

  readonly all = computed(() =>
    inOrder(this.roles.hasValue() ? this.roles.value() : [], ({ isDefault, name }) =>
      isDefault ? DEFAULT_ROLES.indexOf(name) : -1,
    ),
  );

  find(id: string): Role | undefined {
    return this.all().find((role) => role.id === id);
  }

  choices(roles: readonly Role[]): Choice[] {
    return roles.map(({ id, name }) => ({ value: id, text: this.language.role(name) }));
  }

  givable(has: (permission: Permission) => boolean, current?: string): Role[] {
    return this.all().filter(({ id, permissions }) => id === current || permissions.every(has));
  }

  async create(role: Pick<Role, 'name'> & { permissions: readonly Permission[] }) {
    await this.server.post(this.path(), role);
  }

  async change(id: string, changes: { name?: string; permissions?: readonly Permission[] }) {
    await this.server.patch(this.path(id), changes);
  }

  async remove(id: string) {
    await this.server.delete(this.path(id));
    this.roles.reload();
  }

  async refresh() {
    this.roles.set(await this.server.get<Role[]>(this.path()));
    this.workspaces.details.reload();
    await this.workspaces.reload();
  }

  private path(id = ''): string {
    return `${this.workspaces.path('/roles')}${id && `/${id}`}`;
  }
}

function inOrder<T>(items: readonly T[], placeOf: (item: T) => number): T[] {
  const place = (item: T) => (placeOf(item) < 0 ? items.length : placeOf(item));
  return [...items].sort((one, other) => place(one) - place(other));
}
