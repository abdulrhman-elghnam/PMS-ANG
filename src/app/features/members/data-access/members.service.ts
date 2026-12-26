import { Service, inject } from '@angular/core';
import type { Named } from '@core/http/api.model';
import { Server } from '@core/http/server.service';
import { loadMembers } from '@core/workspace/members.util';
import type { Member } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';

@Service({ autoProvided: false })
export class Members {
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly all = loadMembers();

  async changeRole({ id }: Member, role: Named) {
    const before = this.all.value();
    this.all.update((members) =>
      members?.map((member) => (member.id === id ? { ...member, role } : member)),
    );
    try {
      await this.server.patch(this.pathOf(id), { roleId: role.id });
    } catch (error) {
      this.all.set(before);
      throw error;
    }
  }

  async remove({ id }: Member) {
    await this.server.delete(this.pathOf(id));
    this.all.reload();
  }

  private pathOf(id: string): string {
    return `${this.workspaces.path('/members')}/${id}`;
  }
}
