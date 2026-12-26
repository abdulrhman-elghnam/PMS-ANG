import { Service, computed, inject, signal } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import { Session } from '../auth/session.service';
import { recall, remember } from '../config/memory.util';
import { load } from '../http/load.util';
import { Server } from '../http/server.service';
import type { Permission } from './permission.model';
import type { Project, Workspace, WorkspaceDetails } from './workspace.model';

@Service()
export class Workspaces {
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  private readonly session = inject(Session);
  private readonly slug = signal(recall('workspace'));
  private started: Promise<void> | undefined;

  readonly list = signal<readonly Workspace[]>([]);
  readonly current = computed(() => {
    const list = this.list();
    return list.find((workspace) => workspace.slug === this.slug()) ?? list.at(0);
  });
  private readonly id = computed(() => this.current()?.id);

  readonly details = load<WorkspaceDetails>(() => this.path());
  readonly projects = load<Project[]>(() => this.path('/projects'));
  readonly openProjects = computed(() => {
    const projects = this.projects.hasValue() ? this.projects.value() : [];
    return projects.filter((project) => !project.archivedAt);
  });

  start(): Promise<void> {
    return (this.started ??= this.reload().catch((error: unknown) => {
      this.started = undefined;
      throw error;
    }));
  }

  async reload() {
    this.list.set(await this.server.get<Workspace[]>('/workspaces'));
  }

  enter(slug: string): boolean {
    if (!this.list().some((workspace) => workspace.slug === slug)) return false;
    this.slug.set(slug);
    remember('workspace', slug);
    return true;
  }

  async leave({ id }: Workspace) {
    await this.server.delete(`/workspaces/${id}/members/${this.session.me()?.id}`);
    await this.reload();
  }

  can(permission: Permission): boolean {
    return this.details.hasValue() && this.details.value().permissions.includes(permission);
  }

  path(rest = ''): string | undefined {
    const id = this.id();
    return id && `/workspaces/${id}${rest}`;
  }

  link(...parts: string[]): string[] {
    return ['/w', this.current()?.slug ?? '', ...parts];
  }

  task(workspaceId: string, key: string): UrlTree {
    const workspace = this.list().find(({ id }) => id === workspaceId);
    const dash = key.lastIndexOf('-');
    return this.router.createUrlTree(['/w', workspace?.slug ?? '', key.slice(0, dash)], {
      queryParams: { task: key.slice(dash + 1) },
    });
  }
}
