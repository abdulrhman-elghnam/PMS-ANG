import { Service, computed, inject, resource } from '@angular/core';
import { Language } from '../language/language';
import type { Choice } from '../parts/select';
import { load } from '../server/load';
import { Server } from '../server/server';
import { PERMISSIONS, type Permission, type PermissionInfo, type Role } from '../server/types';
import { Workspaces } from '../shell/workspaces';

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
}

function inOrder<T>(items: readonly T[], placeOf: (item: T) => number): T[] {
  const place = (item: T) => (placeOf(item) < 0 ? items.length : placeOf(item));
  return [...items].sort((one, other) => place(one) - place(other));
}
