import { Service, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Live } from '../server/live';
import { loadPages } from '../server/load';
import { Server } from '../server/server';
import type { Comment, LiveEvent } from '../server/types';
import { OpenTask } from './open-task';

@Service({ autoProvided: false })
export class Talk {
  private readonly server = inject(Server);
  private readonly taskId = inject(OpenTask).id;
  private readonly path = `/tasks/${this.taskId}/comments`;

  readonly pages = loadPages<Comment>(() => ({ path: this.path }));
  private readonly added = signal<readonly Comment[]>([]);
  private readonly changed = signal<ReadonlyMap<string, Comment | null>>(new Map());
  readonly comments = computed(() => {
    const all = [...this.pages.items(), ...this.added()];
    const latest = new Map(all.map((comment) => [comment.id, comment]));
    const changed = this.changed();
    return [...latest.values()].flatMap((comment) =>
      changed.has(comment.id) ? (changed.get(comment.id) ?? []) : comment,
    );
  });

  constructor() {
    inject(Live)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => this.hear(event));
  }

  async send(body: string, mentions: string[]) {
    this.add(await this.server.post<Comment>(this.path, { body, mentions }));
  }

  async edit({ id }: Comment, body: string) {
    this.change(id, await this.server.patch<Comment>(`/comments/${id}`, { body }));
  }

  async remove({ id }: Comment) {
    await this.server.delete(`/comments/${id}`);
    this.change(id, null);
  }

  private hear(event: LiveEvent) {
    switch (event.type) {
      case 'comment.created':
        if (event.data.taskId === this.taskId) this.add(event.data);
        break;
      case 'comment.updated':
        this.change(event.data.id, event.data);
        break;
      case 'comment.deleted':
        this.change(event.data.id, null);
        break;
      case 'reconnected':
        this.pages.first.reload();
        break;
    }
  }

  private add(comment: Comment) {
    this.added.update((added) => [...added, comment]);
  }

  private change(id: string, comment: Comment | null) {
    this.changed.update((changed) => new Map(changed).set(id, comment));
  }
}
