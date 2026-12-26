import type { Card } from '@shared/models/card.model';
import type { Board, ColumnInfo } from '../models/board.model';

export interface Filter {
  search: string;
  columnId: string;
  assigneeId: string;
  priority: string;
}

export const NO_FILTER: Filter = { search: '', columnId: '', assigneeId: '', priority: '' };

export function matches(card: Card, { search, columnId, assigneeId, priority }: Filter): boolean {
  const words = search.trim().toLowerCase();
  return (
    (!words || `${card.key} ${card.title}`.toLowerCase().includes(words)) &&
    (!columnId || card.columnId === columnId) &&
    (!assigneeId || card.assignees.some(({ id }) => id === assigneeId)) &&
    (!priority || card.priority === priority)
  );
}

export function cardIn(board: Board, id: string): Card | undefined {
  return board.columns.flatMap(({ tasks }) => tasks).find((card) => card.id === id);
}

export function withCard(board: Board, card: Card): Board {
  const { columns } = withoutCard(board, card.id);
  return {
    columns: columns.map((column) =>
      column.id === card.columnId
        ? { ...column, tasks: [...column.tasks, card].sort(byPlace) }
        : column,
    ),
  };
}

export function withoutCard(board: Board, id: string): Board {
  return {
    columns: board.columns.map((column) =>
      column.tasks.some((card) => card.id === id)
        ? { ...column, tasks: column.tasks.filter((card) => card.id !== id) }
        : column,
    ),
  };
}

export function withColumn(board: Board, info: ColumnInfo): Board {
  const tasks = board.columns.find(({ id }) => id === info.id)?.tasks ?? [];
  const others = board.columns.filter(({ id }) => id !== info.id);
  return {
    columns: [...others, { ...info, tasks }].sort((one, other) => one.position - other.position),
  };
}

export function positionAt(
  all: readonly Placed[],
  shown: readonly Placed[],
  index: number,
): number {
  const placeOf = ({ id }: Placed) => all.findIndex((other) => other.id === id);
  const before = shown.slice(0, index).map(placeOf).filter(isKnown).at(-1);
  if (before !== undefined) return between(all[before], all[before + 1]);
  const after = shown.slice(index).map(placeOf).find(isKnown);
  return after === undefined ? between(all.at(-1)) : between(all[after - 1], all[after]);
}

interface Placed {
  id: string;
  position: number;
}

function between(before?: Placed, after?: Placed): number {
  if (!before) return after ? after.position - 1 : 1;
  return after ? (before.position + after.position) / 2 : before.position + 1;
}

function isKnown(place: number): boolean {
  return place >= 0;
}

function byPlace(one: Card, other: Card): number {
  return one.position - other.position || one.number - other.number;
}
