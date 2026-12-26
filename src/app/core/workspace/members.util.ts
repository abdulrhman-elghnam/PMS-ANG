import { type ResourceRef, inject } from '@angular/core';
import { load } from '../http/load.util';
import type { Member } from './workspace.model';
import { Workspaces } from './workspaces.service';

export function loadMembers(wanted = () => true): ResourceRef<Member[] | undefined> {
  const workspaces = inject(Workspaces);
  return load<Member[]>(() => (wanted() ? workspaces.path('/members') : undefined));
}
