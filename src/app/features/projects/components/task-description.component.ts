import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import {
  Component,
  DestroyRef,
  type ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { LucidePencil } from '@lucide/angular';
import { Problem, problemOf } from '@core/http/problem.util';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import { Notice } from '@shared/components/notice.component';
import { Waiting } from '@shared/components/waiting.component';
import { Written } from '@shared/components/written.component';
import { OpenTask } from '../data-access/open-task.service';

@Component({
  selector: 'app-task-description',
  imports: [CdkTextareaAutosize, LucidePencil, Notice, Waiting, Written],
  host: { class: 'flex flex-col' },
  template: `
    @if (open.details.hasValue()) {
      @if (editing()) {
        <textarea
          #box
          cdkTextareaAutosize
          dir="auto"
          maxlength="50000"
          class="box h-auto resize-none py-2.5"
          [cdkAutosizeMinRows]="4"
          [cdkAutosizeMaxRows]="24"
          [placeholder]="text().newTask.hint"
          [attr.aria-label]="text().fields.description"
          [value]="before()"
          (keydown.escape)="$event.stopPropagation(); box.blur()"
          (blur)="save(box.value)"
        ></textarea>
        @if (problem(); as problem) {
          <app-notice
            role="alert"
            class="mt-2"
            [message]="problem.message"
            [action]="problem.status === 409 ? text().task.loadAgain : undefined"
            (act)="loadAgain()"
          />
        }
      } @else {
        <div class="flex h-8 items-center gap-1">
          <h3 class="font-medium">{{ text().fields.description }}</h3>
          @if (editable()) {
            <button
              type="button"
              class="btn-icon"
              [attr.aria-label]="text().task.editDescription"
              (click)="edit()"
            >
              <svg lucidePencil size="16"></svg>
            </button>
          }
        </div>
        @if (open.details.value().description; as description) {
          <app-written [text]="description" />
        } @else if (editable()) {
          <button
            type="button"
            class="self-start rounded-sm text-ink-3 hover:text-ink"
            (click)="edit()"
          >
            {{ text().task.addDescription }}
          </button>
        }
      }
    } @else {
      <app-waiting [for]="open.details" />
    }
  `,
})
export class TaskDescription {
  private readonly box = viewChild<ElementRef<HTMLTextAreaElement>>('box');
  private readonly injector = inject(Injector);
  private readonly life = inject(DestroyRef);
  private readonly messages = inject(Messages);
  protected readonly open = inject(OpenTask);
  protected readonly text = inject(Language).text;

  readonly editable = input(false);

  protected readonly editing = signal(false);
  protected readonly before = signal('');
  protected readonly problem = signal<Problem | undefined>(undefined);

  protected edit() {
    this.before.set(this.open.details.value()?.description ?? '');
    this.problem.set(undefined);
    this.editing.set(true);
    afterNextRender(() => this.box()?.nativeElement.focus(), { injector: this.injector });
  }

  protected async save(description: string) {
    if (!this.editing()) return;
    if (description === this.before()) return this.editing.set(false);
    try {
      if (this.open.details.value()?.description !== this.before()) {
        throw new Problem(this.text().task.changedMeanwhile, 409);
      }
      await this.open.save({ description });
      this.editing.set(false);
    } catch (error) {
      if (this.life.destroyed) this.messages.problem(error);
      this.problem.set(problemOf(error, this.text()));
    }
  }

  protected loadAgain() {
    this.open.details.reload();
    this.editing.set(false);
  }
}
