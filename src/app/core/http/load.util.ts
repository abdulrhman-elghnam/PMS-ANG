import {
  type ResourceRef,
  type Signal,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { Messages } from '../ui/messages.service';
import type { Page } from './api.model';
import { type Query, Server } from './server.service';

const PAGE_SIZE = 50;

export interface Request {
  path: string;
  query?: Query;
}

export interface Pages<T> {
  first: ResourceRef<Page<T> | undefined>;
  items: Signal<T[]>;
  hasMore: Signal<boolean>;
  loadingMore: Signal<boolean>;
  showMore: () => Promise<void>;
}

export function load<T>(path: () => string | undefined): ResourceRef<T | undefined> {
  const server = inject(Server);
  return resource({ params: path, loader: ({ params }) => server.get<T>(params) });
}

export function loadPages<T>(request: () => Request | undefined): Pages<T> {
  const server = inject(Server);
  const messages = inject(Messages);

  const read = ({ path, query }: Request, cursor?: string | null) =>
    server.get<Page<T>>(path, { ...query, limit: PAGE_SIZE, ...(cursor && { cursor }) });

  const first = resource({ params: request, loader: ({ params }) => read(params) });
  const latest = computed(() => (first.hasValue() ? first.value() : undefined));
  const rest = linkedSignal<Page<T> | undefined, Page<T>[]>({
    source: latest,
    computation: () => [],
  });
  const next = computed(() => (rest().at(-1) ?? latest())?.nextCursor ?? null);
  const loadingMore = signal(false);

  return {
    first,
    items: computed(() => [latest(), ...rest()].flatMap((page) => page?.items ?? [])),
    hasMore: computed(() => next() !== null),
    loadingMore: loadingMore.asReadonly(),
    async showMore() {
      const [start, params, cursor] = [latest(), request(), next()];
      if (!params || !cursor || loadingMore()) return;
      loadingMore.set(true);
      await messages.attempt(async () => {
        const page = await read(params, cursor);
        if (latest() === start) rest.update((pages) => [...pages, page]);
      });
      loadingMore.set(false);
    },
  };
}
