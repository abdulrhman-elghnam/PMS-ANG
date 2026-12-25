import { Service, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { load } from '../server/load';
import type { Access, Permission, Person, Project, ProjectDetails } from '../server/types';
import { Workspaces } from '../shell/workspaces';
import { NO_FILTER } from './cards';

@Service({ autoProvided: false })
export class CurrentProject {
  private readonly router = inject(Router);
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

  async leave() {
    await this.router.navigate(this.workspaces.link('projects'));
    this.workspaces.projects.reload();
  }
}
