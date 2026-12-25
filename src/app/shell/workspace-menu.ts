import { CdkMenu, CdkMenuItem, CdkMenuItemRadio } from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideCheck, LucideLogOut, LucidePlus } from '@lucide/angular';
import { Language } from '../language/language';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { Server } from '../server/server';
import { Session } from '../server/session';
import type { Workspace } from '../server/types';
import { WorkspaceName } from './workspace-name';
import { Workspaces } from './workspaces';

@Component({
  selector: 'app-workspace-menu',
  imports: [
    CdkMenu,
    CdkMenuItem,
    CdkMenuItemRadio,
    LucideCheck,
    LucideLogOut,
    LucidePlus,
    RouterLink,
    WorkspaceName,
  ],
  template: `
    <div
      class="menu my-1.5 max-h-[80dvh] w-66 overflow-y-auto"
      cdkMenu
      [attr.aria-label]="text().nav.workspaces"
    >
      @for (workspace of workspaces.list(); track workspace.id) {
        <button
          type="button"
          class="menu-item h-13"
          cdkMenuItemRadio
          [class.bg-brand-soft]="workspace.id === workspaces.current()?.id"
          [cdkMenuItemChecked]="workspace.id === workspaces.current()?.id"
          (cdkMenuItemTriggered)="open(workspace)"
        >
          <app-workspace-name [workspace]="workspace" />
          @if (workspace.id === workspaces.current()?.id) {
            <svg lucideCheck size="18" class="shrink-0 text-brand-ink"></svg>
          }
        </button>
      }
      <hr class="my-1.5 border-line" />
      <a class="menu-item" routerLink="/new-workspace" cdkMenuItem>
        <svg lucidePlus size="18" class="shrink-0 text-ink-2"></svg>
        {{ text().newWorkspace.title }}
      </a>
      @if (canLeave(); as workspace) {
        <button
          type="button"
          class="menu-item text-red-ink"
          cdkMenuItem
          (cdkMenuItemTriggered)="leave(workspace)"
        >
          <svg lucideLogOut size="18" class="shrink-0 rtl:-scale-x-100"></svg>
          <bdi class="truncate">{{ text().nav.leave(workspace.name) }}</bdi>
        </button>
      }
    </div>
  `,
})
export class WorkspaceMenu {
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);
  private readonly server = inject(Server);
  private readonly session = inject(Session);
  protected readonly text = inject(Language).text;
  protected readonly workspaces = inject(Workspaces);

  protected readonly canLeave = computed(() => {
    const workspace = this.workspaces.current();
    return workspace && workspace.ownerId !== this.session.me()?.id ? workspace : undefined;
  });

  protected open({ slug }: Workspace) {
    void this.router.navigate(['/w', slug, 'projects']);
  }

  protected async leave({ id, name }: Workspace) {
    const { nav } = this.text();
    const question: Question = {
      title: nav.leave(name),
      details: nav.leaveText,
      action: nav.leaveAction,
      run: async () => {
        await this.server.delete(`/workspaces/${id}/members/${this.session.me()?.id}`);
        await this.workspaces.reload();
      },
    };
    if (await this.dialogs.open(Confirm, question)) {
      await this.router.navigateByUrl(this.workspaces.current() ? '/' : '/new-workspace');
    }
  }
}
