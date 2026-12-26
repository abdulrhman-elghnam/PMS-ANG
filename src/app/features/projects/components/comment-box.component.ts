import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import {
  Component,
  DestroyRef,
  type ElementRef,
  computed,
  inject,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Session } from '@core/auth/session.service';
import type { Person } from '@core/http/api.model';
import { type Problem, problemOf } from '@core/http/problem.util';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import { Avatar } from '@shared/components/avatar.component';
import { Notice } from '@shared/components/notice.component';
import { CurrentProject } from '../data-access/current-project.service';
import { OpenTask } from '../data-access/open-task.service';
import { Talk } from '../data-access/talk.service';
import { Tasks } from '../data-access/tasks.service';
import { askedFor, mentionsIn, peopleFor } from '../utils/mentions.util';

@Component({
  selector: 'app-comment-box',
  imports: [Avatar, CdkTextareaAutosize, Notice],
  host: { class: 'block shrink-0 border-t border-line px-4 pt-3 pb-4 md:px-6' },
  template: `
    @if (problem(); as problem) {
      <app-notice role="alert" class="mb-3" [message]="problem.message" />
    }
    <form class="flex items-end gap-2 md:gap-3" (submit)="send($event)">
      <app-avatar class="mb-2 max-md:hidden" [person]="session.me() ?? null" />
      <div class="relative flex min-w-0 flex-1 flex-col">
        @if (found().length) {
          <ul
            id="comment-people"
            role="listbox"
            class="menu absolute start-0 bottom-full z-1 mb-1.5 w-65 max-w-full"
            [attr.aria-label]="text().task.choosePeople"
          >
            @for (person of found(); track person.id) {
              <li
                role="option"
                class="menu-item cursor-pointer"
                [id]="'mention-' + person.id"
                [class.bg-sunken]="person === chosen()"
                [attr.aria-selected]="person === chosen()"
                (mousedown)="$event.preventDefault()"
                (click)="mention(person)"
              >
                <app-avatar [person]="person" />
                <span class="one-line">
                  <bdi>{{ person.fullName }}</bdi>
                </span>
              </li>
            }
          </ul>
        }
        <textarea
          #box
          cdkTextareaAutosize
          rows="1"
          dir="auto"
          maxlength="10000"
          aria-autocomplete="list"
          class="box h-auto resize-none py-[9px]"
          [cdkAutosizeMinRows]="1"
          [cdkAutosizeMaxRows]="8"
          [placeholder]="text().task.write"
          [attr.aria-label]="text().task.write"
          [attr.aria-controls]="found().length ? 'comment-people' : null"
          [attr.aria-activedescendant]="chosen() ? 'mention-' + chosen()?.id : null"
          [value]="body()"
          (input)="type(box)"
          (click)="look(box)"
          (keydown)="press($event)"
          (blur)="asked.set(undefined)"
        ></textarea>
      </div>
      <button type="submit" class="btn btn-primary h-11 md:h-10" [disabled]="sending()">
        {{ text().task.send }}
      </button>
    </form>
  `,
})
export class CommentBox {
  private readonly box = viewChild.required<ElementRef<HTMLTextAreaElement>>('box');
  private readonly current = inject(CurrentProject);
  private readonly drafts = inject(Tasks).drafts;
  private readonly life = inject(DestroyRef);
  private readonly messages = inject(Messages);
  private readonly talk = inject(Talk);
  private readonly taskId = inject(OpenTask).id;
  private readonly mentioned: Person[] = [];
  protected readonly session = inject(Session);
  protected readonly text = inject(Language).text;

  readonly sent = output();

  protected readonly body = signal(this.drafts.get(this.taskId) ?? '');
  protected readonly problem = signal<Problem | undefined>(undefined);
  protected readonly sending = signal(false);
  protected readonly asked = signal<string | undefined>(undefined);
  protected readonly found = computed(() => {
    const asked = this.asked();
    if (asked === undefined) return [];
    const others = this.current.people().filter(({ id }) => id !== this.session.me()?.id);
    return peopleFor(asked, others);
  });
  protected readonly chosen = linkedSignal<Person | undefined>(() => this.found()[0]);

  protected type(box: HTMLTextAreaElement) {
    this.body.set(box.value);
    this.drafts.set(this.taskId, box.value);
    this.look(box);
  }

  protected look({ selectionStart, value }: HTMLTextAreaElement) {
    this.asked.set(askedFor(value.slice(0, selectionStart)));
  }

  protected press(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      void this.send(event);
    } else if (this.found().length) {
      this.pressInList(event);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      this.box().nativeElement.blur();
    }
  }

  protected mention(person: Person) {
    const box = this.box().nativeElement;
    const end = box.selectionStart;
    const start = end - (this.asked()?.length ?? 0);
    box.setRangeText(`${person.fullName} `, start, end, 'end');
    this.mentioned.push(person);
    this.type(box);
  }

  protected async send(event: Event) {
    event.preventDefault();
    const body = this.body().trim();
    if (!body || this.sending()) return;
    this.sending.set(true);
    this.problem.set(undefined);
    try {
      await this.talk.send(body, mentionsIn(body, [...this.mentioned, ...this.current.people()]));
      this.drafts.delete(this.taskId);
      if (this.life.destroyed) return;
      this.body.set('');
      this.sent.emit();
    } catch (error) {
      if (this.life.destroyed) this.messages.problem(error);
      this.problem.set(problemOf(error, this.text()));
    }
    this.sending.set(false);
  }

  private pressInList(event: KeyboardEvent) {
    const [found, chosen] = [this.found(), this.chosen()];
    const place = chosen ? found.indexOf(chosen) : 0;
    switch (event.key) {
      case 'ArrowDown':
        this.chosen.set(found[(place + 1) % found.length]);
        break;
      case 'ArrowUp':
        this.chosen.set(found.at(place - 1));
        break;
      case 'Enter':
      case 'Tab':
        if (chosen) this.mention(chosen);
        break;
      case 'Escape':
        this.asked.set(undefined);
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }
}
