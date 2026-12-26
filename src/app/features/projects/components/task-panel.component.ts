import { DialogRef } from '@angular/cdk/dialog';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, DOCUMENT, Injector, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  LucideArrowLeft,
  LucideEllipsis,
  LucideLink,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import { filter, merge } from 'rxjs';
import { Language } from '@core/language/language.service';
import { Dialogs } from '@core/ui/dialogs.service';
import { Links } from '@core/ui/links.service';
import { Messages } from '@core/ui/messages.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { Confirm, type Question } from '@shared/components/confirm.component';
import { type Edited, InlineText } from '@shared/components/inline-text.component';
import { ShowMore } from '@shared/components/show-more.component';
import { Waiting } from '@shared/components/waiting.component';
import type { Card } from '@shared/models/card.model';
import { CurrentProject } from '../data-access/current-project.service';
import { OpenTask } from '../data-access/open-task.service';
import { Talk } from '../data-access/talk.service';
import { Tasks } from '../data-access/tasks.service';
import { CommentBox } from './comment-box.component';
import { CommentRow } from './comment-row.component';
import { TaskDescription } from './task-description.component';
import { TaskFields } from './task-fields.component';
import { TaskHistory } from './task-history.component';

@Component({
  selector: 'app-task-panel',
  imports: [
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    CommentBox,
    CommentRow,
    InlineText,
    LucideArrowLeft,
    LucideEllipsis,
    LucideLink,
    LucideTrash2,
    LucideX,
    ShowMore,
    TaskDescription,
    TaskFields,
    TaskHistory,
    Waiting,
  ],
  providers: [OpenTask, Talk],
  host: { class: 'flex h-full flex-col' },
  template: `
    @if (open.card(); as card) {
      <header class="flex h-13 shrink-0 items-center gap-1 px-2 md:h-14 md:ps-6 md:pe-4">
        <button
          type="button"
          class="btn-icon md:hidden"
          [attr.aria-label]="text().back"
          (click)="close()"
        >
          <svg lucideArrowLeft size="20" class="rtl:-scale-x-100"></svg>
        </button>
        <span class="text-base font-semibold md:text-xs md:font-medium md:text-ink-3">
          {{ card.key }}
        </span>
        <button
          type="button"
          class="btn-icon max-md:hidden"
          [attr.aria-label]="text().task.copyLink"
          (click)="copyLink(card)"
        >
          <svg lucideLink size="18"></svg>
        </button>
        <span class="flex-1"></span>
        @if (current.can('task.delete')) {
          <button
            type="button"
            class="btn-icon max-md:hidden"
            [attr.aria-label]="text().task.remove"
            (click)="remove(card)"
          >
            <svg lucideTrash2 size="18"></svg>
          </button>
        }
        <button
          type="button"
          class="btn-icon md:hidden"
          [attr.aria-label]="text().more"
          [cdkMenuTriggerFor]="more"
        >
          <svg lucideEllipsis size="20"></svg>
        </button>
        <button
          type="button"
          class="btn-icon max-md:hidden"
          [attr.aria-label]="text().close"
          (click)="close()"
        >
          <svg lucideX size="20"></svg>
        </button>
      </header>
      <ng-template #more>
        <div class="menu my-1.5 w-55" cdkMenu>
          <button
            type="button"
            class="menu-item"
            cdkMenuItem
            (cdkMenuItemTriggered)="copyLink(card)"
          >
            {{ text().task.copyLink }}
          </button>
          @if (current.can('task.delete')) {
            <button
              type="button"
              class="menu-item text-red-ink"
              cdkMenuItem
              (cdkMenuItemTriggered)="remove(card)"
            >
              {{ text().task.remove }}
            </button>
          }
        </div>
      </ng-template>
      <div
        #scroller
        class="relative flex min-h-0 flex-1 flex-col gap-4.5 overflow-y-auto px-4 pb-4 md:px-6"
      >
        @if (current.can('task.update')) {
          <app-inline-text
            class="-mx-2 shrink-0 text-xl font-semibold"
            [label]="text().fields.title"
            [most]="200"
            [value]="card.title"
            (edited)="rename(card, $event)"
          />
        } @else {
          <h2 class="py-1 text-xl font-semibold wrap-anywhere" dir="auto">{{ card.title }}</h2>
        }
        <app-task-fields [card]="card" [editable]="current.can('task.update')" />
        <app-task-description [editable]="current.can('task.update')" />
        <div class="flex gap-6 border-b border-line">
          <button
            type="button"
            class="tab"
            [attr.aria-current]="history() ? null : 'true'"
            (click)="history.set(false)"
          >
            {{ text().task.comments }}
          </button>
          <button
            type="button"
            class="tab"
            [attr.aria-current]="history() ? 'true' : null"
            (click)="history.set(true)"
          >
            {{ text().task.history }}
          </button>
        </div>
        @if (history()) {
          <app-task-history />
        } @else if (talk.pages.first.hasValue()) {
          @for (comment of talk.comments(); track comment.id) {
            <app-comment-row [comment]="comment" />
          } @empty {
            <p class="text-ink-2">{{ text().task.noComments }}</p>
          }
          <app-show-more [pages]="talk.pages" />
        } @else {
          <app-waiting [for]="talk.pages.first" />
        }
      </div>
      @if (!history() && current.can('comment.create')) {
        <app-comment-box (sent)="scrollDown(scroller)" />
      }
    }
  `,
})
export class TaskPanel {
  private readonly dialogs = inject(Dialogs);
  private readonly injector = inject(Injector);
  private readonly links = inject(Links);
  private readonly messages = inject(Messages);
  private readonly page = inject(DOCUMENT);
  private readonly ref = inject(DialogRef);
  private readonly router = inject(Router);
  private readonly tasks = inject(Tasks);
  private readonly workspaces = inject(Workspaces);
  protected readonly current = inject(CurrentProject);
  protected readonly open = inject(OpenTask);
  protected readonly talk = inject(Talk);
  protected readonly text = inject(Language).text;

  protected readonly history = signal(false);

  constructor() {
    const escapes = this.ref.keydownEvents.pipe(filter(({ key }) => key === 'Escape'));
    merge(escapes, this.ref.backdropClick)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.close());
  }

  protected close() {
    (this.page.activeElement as HTMLElement | null)?.blur();
    this.ref.close();
  }

  protected copyLink({ key }: Card) {
    const { workspaceId = '' } = this.current.project() ?? {};
    const address = this.workspaces.task(workspaceId, key);
    void this.links.copy(this.links.full(this.router.serializeUrl(address)));
  }

  protected rename(card: Card, { before, after }: Edited) {
    if (card.title === before) void this.tasks.attempt(this.open.save({ title: after }));
    else this.messages.problem(this.text().task.changedMeanwhile);
  }

  protected async remove(card: Card) {
    const { task } = this.text();
    const question: Question = {
      title: task.removeTitle(card.key),
      details: task.removeText,
      action: task.remove,
      run: () => this.tasks.remove(card),
    };
    if (await this.dialogs.open(Confirm, question)) this.ref.close();
  }

  protected scrollDown(scroller: HTMLElement) {
    afterNextRender(() => scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' }), {
      injector: this.injector,
    });
  }
}
