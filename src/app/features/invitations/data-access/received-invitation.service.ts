import { Service, inject } from '@angular/core';
import { Server } from '@core/http/server.service';
import type { Workspace } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';

const KEPT = 'invitation';

@Service({ autoProvided: false })
export class ReceivedInvitation {
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly token = takeToken();

  async accept(): Promise<Workspace | undefined> {
    const { workspaceId } = await this.server.post<{ workspaceId: string }>('/invitations/accept', {
      token: this.token,
    });
    sessionStorage.removeItem(KEPT);
    await this.workspaces.reload();
    return this.workspaces.list().find(({ id }) => id === workspaceId);
  }
}

function takeToken(): string | null {
  const token = location.hash.slice(1);
  if (token) {
    sessionStorage.setItem(KEPT, token);
    history.replaceState(history.state, '', location.pathname);
  }
  return sessionStorage.getItem(KEPT);
}
