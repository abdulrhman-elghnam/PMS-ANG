import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Language } from '../language/language';
import { Avatar } from '../parts/avatar';
import { Notice } from '../parts/notice';
import { type Problem, problemOf } from '../server/problem';
import { Server } from '../server/server';
import { Session } from '../server/session';
import { Workspaces } from '../shell/workspaces';
import { Gate } from './gate';

const KEPT = 'invitation';

@Component({
  selector: 'app-invitation',
  imports: [Avatar, Gate, Notice, RouterLink],
  template: `
    <app-gate [heading]="text().invitation.title">
      @if (!token) {
        <app-notice [message]="text().invitation.incomplete" />
        <a class="btn btn-large btn-secondary" routerLink="/">{{ text().problems.home }}</a>
      } @else {
        <p class="text-ink-2">{{ text().invitation.text }}</p>
        @if (problem(); as problem) {
          <app-notice role="alert" [message]="problem.message" />
        }
        @if (session.me(); as me) {
          <div class="flex items-center gap-3 rounded-lg border border-line bg-sunken px-3.5 py-3">
            <app-avatar size="m" [person]="me" />
            <p class="flex min-w-0 flex-col items-start">
              <bdi class="max-w-full truncate font-medium">{{ me.fullName }}</bdi>
              <bdi class="max-w-full truncate text-xs text-ink-2">{{ me.email }}</bdi>
            </p>
          </div>
          @if (isOver()) {
            <a class="btn btn-large btn-primary" routerLink="/">{{ text().problems.home }}</a>
          } @else if (problem()?.status !== 403) {
            <button
              type="button"
              class="btn btn-large btn-primary"
              [disabled]="busy()"
              (click)="accept()"
            >
              {{ text().invitation.accept }}
            </button>
          }
          <button
            type="button"
            [class]="problem()?.status === 403 ? 'btn btn-large btn-primary' : 'link self-start'"
            (click)="leave()"
          >
            {{ text().invitation.other }}
          </button>
        } @else {
          <p>{{ text().invitation.signIn }}</p>
          <a class="btn btn-large btn-primary" routerLink="/sign-in" [queryParams]="here">
            {{ text().signIn.title }}
          </a>
          <a class="link self-start" routerLink="/register" [queryParams]="here">
            {{ text().signIn.register }}
          </a>
        }
      }
    </app-gate>
  `,
})
export default class Invitation {
  private readonly server = inject(Server);
  private readonly router = inject(Router);
  private readonly workspaces = inject(Workspaces);
  protected readonly session = inject(Session);
  protected readonly text = inject(Language).text;

  protected readonly here = { next: '/invitation' };
  protected readonly token = takeToken();
  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly isOver = computed(() => [404, 409].includes(this.problem()?.status ?? 0));
  protected readonly busy = signal(false);

  protected async accept() {
    this.busy.set(true);
    try {
      const { workspaceId } = await this.server.post<{ workspaceId: string }>(
        '/invitations/accept',
        { token: this.token },
      );
      sessionStorage.removeItem(KEPT);
      await this.workspaces.reload();
      const joined = this.workspaces.list().find((workspace) => workspace.id === workspaceId);
      await this.router.navigate(joined ? ['/w', joined.slug, 'projects'] : ['/']);
    } catch (error) {
      this.problem.set(problemOf(error, this.text()));
    }
    this.busy.set(false);
  }

  protected async leave() {
    try {
      await this.session.signOut('sign-in?next=/invitation');
    } catch (error) {
      this.problem.set(problemOf(error, this.text()));
    }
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
