import { Service, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import type { Person } from '@core/http/api.model';
import { load } from '@core/http/load.util';
import { Server } from '@core/http/server.service';
import type { Permission } from '@core/workspace/permission.model';
import type { Project } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import type { Access } from '../models/access.model';
import type { ProjectDetails } from '../models/project-details.model';
import { NO_FILTER } from '../utils/cards.util';
import type { ProjectFields } from './projects.service';

@Service({ autoProvided: false })
export class CurrentProject {
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  private readonly workspaces = inject(Workspaces);

  readonly key = signal('');
  readonly project = linkedSignal<{ key: string; projects: Project[] }, Project | undefined>({
    source: () => ({
      key: this.key(),
      projects: this.workspaces.projects.hasValue() ? this.workspaces.projects.value() : [],
    }),
    computation: ({ key, projects }, previous) => {
      const before = previous?.source.key === key ? previous.value : undefined;
      return (
        projects.find((project) => project.key === key) ??
        projects.find((project) => project.id === before?.id)
      );
    },
  });
  readonly id = computed(() => this.project()?.id);
  private readonly lookedFor = signal('');
  readonly missing = computed(() => {
    const { projects } = this.workspaces;
    const looked = this.lookedFor() === this.key() && !projects.isLoading();
    return !this.project() && looked && projects.hasValue();
  });

  readonly details = load<ProjectDetails>(() => this.path());
  readonly access = load<Access>(() => this.path('/access'));
  readonly people = computed<Person[]>(() =>
    this.access.hasValue() ? this.access.value().people : [],
  );
  readonly filter = linkedSignal({ source: this.id, computation: () => NO_FILTER });

  constructor() {
    effect(() => {
      const { projects } = this.workspaces;
      const key = this.key();
      if (!key || this.project() || projects.isLoading() || this.lookedFor() === key) return;
      if (untracked(() => projects.reload())) this.lookedFor.set(key);
    });
  }

  can(permission: Permission): boolean {
    return this.details.hasValue() && this.details.value().permissions.includes(permission);
  }

  path(rest = ''): string | undefined {
    const id = this.id();
    return id && `/projects/${id}${rest}`;
  }

  reload() {
    this.workspaces.projects.reload();
    this.details.reload();
  }

  async change(changes: Partial<ProjectFields> & { archived?: boolean }) {
    await this.server.patch(`${this.path()}`, changes);
    this.reload();
  }

  remove() {
    return this.server.delete(`${this.path()}`);
  }

  downloadReport() {
    return this.server.download(`${this.path('/report')}`);
  }

  async leave() {
    await this.router.navigate(this.workspaces.link('projects'));
    this.workspaces.projects.reload();
  }
}
