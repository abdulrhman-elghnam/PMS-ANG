import { Service, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import type { Person } from '@core/http/api.model';
import { load } from '@core/http/load.util';
import { problemOf } from '@core/http/problem.util';
import { Server } from '@core/http/server.service';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import type { Card, Category, Priority } from '@shared/models/card.model';
import type { Board, ColumnInfo } from '../models/board.model';
import type { Task } from '../models/task.model';
import { cardIn, withCard, withColumn, withoutCard } from '../utils/cards.util';
import { CurrentProject } from './current-project.service';

export interface TaskFields {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string | null;
}

type Change = (board: Board) => Board;

@Service({ autoProvided: false })
export class Tasks {
  private readonly current = inject(CurrentProject);
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly text = inject(Language).text;

  readonly board = load<Board>(() => this.current.path('/board'));
  private readonly stale = signal(false);
  private readonly pending = signal<readonly Change[]>([]);
  private last: Promise<unknown> = Promise.resolve();
  readonly drafts = new Map<string, string>();
  lastRemoved = 0;

  readonly columns = computed(() => {
    if (!this.board.hasValue()) return [];
    return this.pending().reduce((board, change) => change(board), this.board.value()).columns;
  });
  readonly cards = computed(() => this.columns().flatMap(({ tasks }) => tasks));
  readonly columnShown = linkedSignal<readonly string[], string>({
    source: () => this.columns().map(({ id }) => id),
    computation: (ids, previous) =>
      previous && ids.includes(previous.value) ? previous.value : (ids[0] ?? ''),
  });

  constructor() {
    effect(() => {
      if (!this.stale() || this.board.isLoading()) return;
      this.stale.set(false);
      untracked(() => this.board.reload());
    });
  }

  refresh() {
    this.stale.set(true);
  }

  keep(card: Card) {
    this.change((board) => {
      const known = cardIn(board, card.id);
      return known && known.version > card.version ? board : withCard(board, card);
    });
  }

  forget(id: string) {
    this.change((board) => withoutCard(board, id));
  }

  keepColumn(column: ColumnInfo) {
    this.change((board) => withColumn(board, column));
  }

  async addColumn(column: { name: string; category: Category }) {
    this.keepColumn(await this.server.post<ColumnInfo>(`${this.current.path('/columns')}`, column));
  }

  changeColumn({ id }: ColumnInfo, changes: Partial<ColumnInfo>): Promise<void> {
    const change = (board: Board) => {
      const column = board.columns.find((other) => other.id === id);
      return column ? withColumn(board, { ...column, ...changes }) : board;
    };
    return this.attempt(
      this.send(change, async () =>
        this.keepColumn(await this.server.patch<ColumnInfo>(`/columns/${id}`, changes)),
      ),
    );
  }

  async removeColumn({ id }: ColumnInfo, moveTasksTo: string) {
    await this.server.delete(`/columns/${id}`, { moveTasksTo });
    this.refresh();
  }

  async create(task: TaskFields & { columnId: string }): Promise<Task> {
    const created = await this.server.post<Task>(`${this.current.path('/tasks')}`, task);
    this.keep(created);
    return created;
  }

  async remove({ id, number }: Card) {
    this.lastRemoved = number;
    await this.server.delete(`/tasks/${id}`);
    this.forget(id);
  }

  edit(card: Card, changes: Partial<TaskFields>): Promise<Task> {
    const { description, ...part } = changes;
    return this.sendCard(card, part, async ({ id, version }) => {
      const task = await this.server.patch<Task>(`/tasks/${id}`, { ...changes, version });
      this.keep(task);
      return task;
    });
  }

  move(card: Card, columnId: string, position: number): Promise<void> {
    const isDone = this.columns().find(({ id }) => id === columnId)?.category === 'done';
    const completedAt = isDone ? (card.completedAt ?? new Date().toISOString()) : null;
    const place = { columnId, position };
    return this.attempt(
      this.sendCard(card, { ...place, completedAt }, async ({ id, version }) =>
        this.keep(await this.server.patch<Card>(`/tasks/${id}/move`, { ...place, version })),
      ),
    );
  }

  assign(card: Card, person: Person, isAssigned: boolean): Promise<void> {
    const change = ({ assignees }: Card) => {
      const others = assignees.filter(({ id }) => id !== person.id);
      return { assignees: isAssigned ? [...others, person] : others };
    };
    const path = `/tasks/${card.id}/assignees/${person.id}`;
    return this.attempt(
      this.sendCard(card, change(card), async () => {
        await (isAssigned ? this.server.put(path) : this.server.delete(path));
        const latest = this.known(card.id);
        if (latest) this.keep({ ...latest, ...change(latest) });
      }),
    );
  }

  async attempt(work: Promise<unknown>): Promise<void> {
    try {
      await work;
    } catch (error) {
      this.messages.problem(error);
      if (problemOf(error, this.text()).status) this.refresh();
    }
  }

  private sendCard<T>(
    card: Card,
    part: Partial<Card>,
    work: (latest: Card) => Promise<T>,
  ): Promise<T> {
    const change = (board: Board) => {
      const latest = cardIn(board, card.id);
      return latest ? withCard(board, { ...latest, ...part }) : board;
    };
    return this.send(change, () => work(this.known(card.id) ?? card));
  }

  private async send<T>(change: Change, work: () => Promise<T>): Promise<T> {
    this.pending.update((all) => [...all, change]);
    const sent = this.last.then(work);
    this.last = sent.catch(() => undefined);
    try {
      return await sent;
    } finally {
      this.pending.update((all) => all.filter((other) => other !== change));
    }
  }

  private known(id: string): Card | undefined {
    return this.board.hasValue() ? cardIn(this.board.value(), id) : undefined;
  }

  private change(edit: Change) {
    const interrupted = this.board.isLoading();
    if (this.board.hasValue()) this.board.set(edit(this.board.value()));
    if (interrupted) this.refresh();
  }
}
