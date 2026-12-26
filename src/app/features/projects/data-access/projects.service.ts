import { Service, inject } from '@angular/core';
import { Server } from '@core/http/server.service';
import type { Project } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';

export type ProjectFields = Pick<Project, 'name' | 'key' | 'description'>;

@Service()
export class Projects {
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  async create(project: ProjectFields): Promise<Project> {
    const path = `${this.workspaces.path('/projects')}`;
    const created = await this.server.post<Project>(path, project);
    this.workspaces.projects.reload();
    return created;
  }

  async bringBack({ id }: Project) {
    await this.server.patch(`/projects/${id}`, { archived: false });
    this.workspaces.projects.reload();
  }
}
