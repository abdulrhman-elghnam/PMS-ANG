import { Service, inject } from '@angular/core';
import { Server } from '@core/http/server.service';
import type { Member, Workspace } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';

type WorkspaceFields = Pick<Workspace, 'name' | 'slug'>;

@Service()
export class WorkspaceEditor {
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  async create(workspace: WorkspaceFields): Promise<Workspace> {
    const created = await this.server.post<Workspace>('/workspaces', workspace);
    await this.open(created.slug);
    return created;
  }

  async change({ name, slug }: WorkspaceFields) {
    await this.server.patch(`${this.workspaces.path()}`, { name, slug });
    await this.open(slug);
  }

  async giveTo({ id }: Member) {
    await this.server.put(`${this.workspaces.path('/owner')}`, { userId: id });
    await this.workspaces.reload();
  }

  async remove() {
    await this.server.delete(`${this.workspaces.path()}`);
    await this.workspaces.reload();
  }

  private async open(slug: string) {
    await this.workspaces.reload();
    this.workspaces.enter(slug);
  }
}
