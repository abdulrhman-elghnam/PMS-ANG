import { type Signal, computed } from '@angular/core';
import { loadMembers } from '@core/workspace/members.util';

export function loadOwnerRole(): Signal<string | undefined> {
  const members = loadMembers();
  return computed(() => {
    const all = members.hasValue() ? members.value() : [];
    return all.find(({ isOwner }) => isOwner)?.role.id;
  });
}
