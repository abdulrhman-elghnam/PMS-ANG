import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import {
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { LucideEllipsis } from '@lucide/angular';
import { Dates } from '../language/dates';
import { Language } from '../language/language';
import { Avatar } from '../parts/avatar';
import { Confirm, type Question } from '../parts/confirm';
import { Dialogs } from '../parts/dialog';
import { Written } from '../parts/written';
import { Messages } from '../server/messages';
import { Session } from '../server/session';
import type { Comment } from '../server/types';
import { CurrentProject } from './current-project';
import { Talk } from './talk';

@Component({
  selector: 'app-comment-row',
  imports: [
    Avatar,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    CdkTextareaAutosize,
    LucideEllipsis,
    Written,
  ],
  host: { class: 'flex gap-3' },
  template: `
    <app-avatar [person]="comment().author" />
    <div class="min-w-0 flex-1 pt-0.5">
      <div class="flex h-5 items-center gap-2">
        <p class="one-line font-medium">
          <bdi>{{ comment().author?.fullName ?? text().someone }}</bdi>
        </p>
        <p class="shrink-0 text-xs text-ink-3">
          {{ dates.moment(comment().createdAt) }}
          @if (comment().editedAt) {
            <span>({{ text().task.edited }})</span>
          }
        </p>
        @if (isMine() || current.can('project.manage')) {
          <button
            type="button"
            class="btn-icon ms-auto"
            [attr.aria-label]="text().more"
            [cdkMenuTriggerFor]="options"
          >
            <svg lucideEllipsis size="18"></svg>
          </button>
        }
      </div>
      @if (editing()) {
        <form class="mt-1.5 flex flex-col gap-2" (submit)="save($event, box.value)">
          <textarea
            #box
            cdkTextareaAutosize
            rows="2"
            dir="auto"
            maxlength="10000"
            class="box h-auto resize-none py-2.5"
            [cdkAutosizeMinRows]="2"
            [cdkAutosizeMaxRows]="12"
            [attr.aria-label]="text().task.editComment"
            [value]="comment().body"
            (keydown.escape)="editing.set(false); $event.stopPropagation()"
            (keydown.control.enter)="save($event, box.value)"
            (keydown.meta.enter)="save($event, box.value)"
          ></textarea>
          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-quiet" (click)="editing.set(false)">
              {{ text().cancel }}
            </button>
            <button type="submit" class="btn btn-primary">{{ text().save }}</button>
          </div>
        </form>
      } @else {
        <app-written class="mt-0.5" [text]="comment().body" [names]="names()" />
      }
    </div>
    <ng-template #options>
      <div class="menu my-1" cdkMenu>
        @if (isMine()) {
          <button type="button" class="menu-item" cdkMenuItem (cdkMenuItemTriggered)="edit()">
            {{ text().task.editComment }}
          </button>
        }
        <button
          type="button"
          class="menu-item text-red-ink"
          cdkMenuItem
          (cdkMenuItemTriggered)="remove()"
        >
          {{ text().task.deleteComment }}
        </button>
      </div>
    </ng-template>
  `,
})
export class CommentRow {
  private readonly box = viewChild<ElementRef<HTMLTextAreaElement>>('box');
  private readonly dialogs = inject(Dialogs);
  private readonly injector = inject(Injector);
  private readonly messages = inject(Messages);
  private readonly session = inject(Session);
  private readonly talk = inject(Talk);
  protected readonly current = inject(CurrentProject);
  protected readonly dates = inject(Dates);
  protected readonly text = inject(Language).text;

  readonly comment = input.required<Comment>();

  protected readonly editing = signal(false);
  protected readonly isMine = computed(() => {
    const { author } = this.comment();
    return !!author && author.id === this.session.me()?.id;
  });
  protected readonly names = computed(() => this.current.people().map(({ fullName }) => fullName));

  protected edit() {
    this.editing.set(true);
    afterNextRender(() => this.box()?.nativeElement.focus(), { injector: this.injector });
  }

  protected async save(event: Event, typed: string) {
    event.preventDefault();
    const body = typed.trim();
    if (!body) return;
    const isDone =
      body === this.comment().body ||
      (await this.messages.attempt(() => this.talk.edit(this.comment(), body)));
    if (isDone) this.editing.set(false);
  }

  protected remove() {
    const { task } = this.text();
    const question: Question = {
      title: task.deleteComment,
      details: task.deleteCommentText,
      action: task.deleteComment,
      run: () => this.talk.remove(this.comment()),
    };
    void this.dialogs.open(Confirm, question);
  }
}
