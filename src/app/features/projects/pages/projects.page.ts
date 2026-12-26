import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucidePlus } from '@lucide/angular';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Messages } from '@core/ui/messages.service';
import type { Project } from '@core/workspace/workspace.model';
import { Workspaces } from '@core/workspace/workspaces.service';
import { PageTop } from '@shared/components/page-top.component';
import { Section } from '@shared/components/section.component';
import { Waiting } from '@shared/components/waiting.component';
import { NewProject } from '../components/new-project.component';
import { Projects } from '../data-access/projects.service';

@Component({
  selector: 'app-projects',
  imports: [LucideChevronRight, LucidePlus, PageTop, RouterLink, Section, Waiting],
  template: `
    <app-page-top [heading]="text().nav.projects">
      @if (workspaces.can('project.create')) {
        <button actions type="button" class="btn btn-primary" (click)="create()">
          <svg lucidePlus size="20"></svg>
          {{ text().projects.new }}
        </button>
      }
    </app-page-top>
    <div class="page">
      @if (workspaces.projects.hasValue()) {
        @for (group of groups(); track group.heading) {
          <app-section [heading]="group.heading">
            <ul class="divide-y divide-line">
              @for (project of group.projects; track project.id) {
                <li class="row-link flex h-16 items-center gap-3 px-4">
                  <span
                    class="flex h-7 min-w-16 shrink-0 items-center justify-center rounded-md bg-board px-2 text-xs font-medium text-ink-2"
                  >
                    {{ project.key }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <a class="one-line font-medium" [routerLink]="workspaces.link(project.key)">
                      <bdi>{{ project.name }}</bdi>
                    </a>
                    <p class="one-line text-xs text-ink-2">
                      <bdi>{{ project.description }}</bdi>
                    </p>
                  </div>
                  <span class="w-45 shrink-0 truncate text-xs text-ink-2 max-md:hidden">
                    {{ note(project) }}
                  </span>
                  <span class="flex shrink-0 justify-end md:w-27.5">
                    @if (project.archivedAt && workspaces.can('project.manage')) {
                      <button
                        type="button"
                        class="btn btn-secondary relative"
                        (click)="bringBack(project)"
                      >
                        {{ text().project.bringBack }}
                      </button>
                    } @else {
                      <svg lucideChevronRight size="16" class="text-ink-3 rtl:-scale-x-100"></svg>
                    }
                  </span>
                </li>
              }
            </ul>
          </app-section>
        } @empty {
          <p class="text-ink-2">
            {{
              workspaces.can('project.create') ? text().projects.empty : text().projects.emptyForYou
            }}
          </p>
        }
      } @else {
        <app-waiting [for]="workspaces.projects" />
      }
    </div>
  `,
})
export default class ProjectsPage {
  private readonly dates = inject(Dates);
  private readonly dialogs = inject(Dialogs);
  private readonly messages = inject(Messages);
  private readonly projects = inject(Projects);
  protected readonly text = inject(Language).text;
  protected readonly workspaces = inject(Workspaces);

  protected readonly groups = computed(() => {
    const { archived, open } = this.text().projects;
    const all = this.workspaces.projects;
    const projects = all.hasValue() ? all.value() : [];
    return [
      { heading: open, projects: projects.filter((project) => !project.archivedAt) },
      { heading: archived, projects: projects.filter((project) => project.archivedAt) },
    ].filter((group) => group.projects.length);
  });

  protected note({ archivedAt, createdAt }: Project): string {
    const { archivedOn, since } = this.text().projects;
    return archivedAt ? archivedOn(this.dates.full(archivedAt)) : since(this.dates.full(createdAt));
  }

  protected create() {
    void this.dialogs.open(NewProject);
  }

  protected bringBack(project: Project) {
    void this.messages.attempt(() => this.projects.bringBack(project));
  }
}
