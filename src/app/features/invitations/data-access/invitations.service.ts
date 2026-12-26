import { Service, inject } from '@angular/core';
import { load } from '@core/http/load.util';
import { Server } from '@core/http/server.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import type { Invitation, SentInvitation } from '../models/invitation.model';

@Service({ autoProvided: false })
export class Invitations {
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly open = load<Invitation[]>(() =>
    this.workspaces.can('member.manage') ? this.workspaces.path('/invitations') : undefined,
  );

  send(invitation: { email: string; roleId: string }): Promise<SentInvitation> {
    return this.server.post(`${this.workspaces.path('/invitations')}`, invitation);
  }

  async cancel(id: string) {
    await this.server.delete(`${this.workspaces.path('/invitations')}/${id}`);
    this.open.update((invitations) => invitations?.filter((other) => other.id !== id));
  }
}
