import { Service, computed, debounced, inject, linkedSignal } from '@angular/core';
import { loadPages } from '@core/http/load.util';
import type { Card } from '@shared/models/card.model';
import { matches } from '../utils/cards.util';
import { CurrentProject } from './current-project.service';
import { Tasks } from './tasks.service';

const TYPING_TIME = 300;

@Service({ autoProvided: false })
export class FoundTasks {
  private readonly current = inject(CurrentProject);
  private readonly tasks = inject(Tasks);

  private readonly typed = debounced(() => this.current.filter().search.trim(), TYPING_TIME);
  private readonly query = computed(() => {
    const search = this.typed.hasValue() ? this.typed.value() : '';
    const { assigneeId, columnId, priority } = this.current.filter();
    return Object.fromEntries(
      Object.entries({ search, assigneeId, columnId, priority }).filter(([, value]) => value),
    );
  });
  readonly pages = loadPages<Card>(() => {
    const path = this.current.path('/tasks');
    return path ? { path, query: this.query() } : undefined;
  });

  private readonly found = linkedSignal<Card[] | undefined, Card[] | undefined>({
    source: () => (this.pages.first.hasValue() ? this.pages.items() : undefined),
    computation: (items, before) =>
      this.pages.first.error() ? undefined : (items ?? before?.value),
  });

  readonly cards = computed<Card[] | undefined>(() => {
    const found = this.found();
    if (!found || !this.tasks.board.hasValue()) return undefined;
    const known = new Map(this.tasks.cards().map((card) => [card.id, card]));
    const newest = found[0]?.number ?? 0;
    const added = [...known.values()]
      .filter((card) => card.number > newest && matches(card, this.current.filter()))
      .sort((one, other) => other.number - one.number);
    return [...added, ...found.flatMap(({ id }) => known.get(id) ?? [])];
  });
}
