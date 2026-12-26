import { DestroyRef, Service, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Session } from '@core/auth/session.service';
import type { Person } from '@core/http/api.model';
import { Live } from '@core/http/live.service';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import type { ProjectEvent } from '../models/project-event.model';
import { CurrentProject } from './current-project.service';
import { Tasks } from './tasks.service';

const MARK_TIME = 5_000;

@Service({ autoProvided: false })
export class LiveChanges {
  private readonly current = inject(CurrentProject);
  private readonly live = inject(Live);
  private readonly messages = inject(Messages);
  private readonly session = inject(Session);
  private readonly tasks = inject(Tasks);
  private readonly text = inject(Language).text;

  readonly movers = signal<ReadonlyMap<string, Person>>(new Map());

  constructor() {
    effect(() => this.live.watch(this.current.id() ?? null));
    inject(DestroyRef).onDestroy(() => this.live.watch(null));
    this.live.events
      .pipe(takeUntilDestroyed())
      .subscribe((event) => this.hear(event as ProjectEvent));
  }

  private hear(event: ProjectEvent) {
    if (event.type === 'reconnected') {
      this.current.details.reload();
      this.current.access.reload();
    }
    if (!('projectId' in event) || event.projectId !== this.current.id()) return;
    if (event.type === 'task.moved') this.mark(event.data.id, event.actorId);

    switch (event.type) {
      case 'task.created':
      case 'task.updated':
      case 'task.moved':
      case 'task.assigned':
      case 'task.unassigned':
        this.tasks.keep(event.data);
        break;
      case 'task.deleted':
        this.tasks.forget(event.data.id);
        break;
      case 'column.created':
      case 'column.updated':
        this.tasks.keepColumn(event.data);
        break;
      case 'column.deleted':
      case 'project.opened':
        this.tasks.refresh();
        break;
      case 'project.updated':
        this.current.reload();
        this.tasks.refresh();
        break;
      case 'project.refused':
        this.current.reload();
        break;
      case 'project.deleted':
        if (this.isMe(event.actorId)) return;
        this.messages.note(this.text().project.deleted);
        void this.current.leave();
        break;
    }
  }

  private mark(card: string, actor: string) {
    const person = this.current.people().find(({ id }) => id === actor);
    if (!person || this.isMe(actor)) return;
    const mover = { ...person };
    this.movers.update((movers) => new Map(movers).set(card, mover));
    setTimeout(
      () =>
        this.movers.update((movers) => new Map([...movers].filter(([, other]) => other !== mover))),
      MARK_TIME,
    );
  }

  private isMe(id: string): boolean {
    return id === this.session.me()?.id;
  }
}
