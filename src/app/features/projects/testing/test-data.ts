import type { Person } from '@core/http/api.model';
import type { Card } from '@shared/models/card.model';
import type { Board } from '../models/board.model';

export function person(fullName: string): Person {
  return { id: fullName, fullName, avatarUrl: null };
}

export function card(number: number, columnId: string, more: Partial<Card> = {}): Card {
  return {
    id: `${number}`,
    projectId: 'shop',
    columnId,
    number,
    key: `SHOP-${number}`,
    title: `Task ${number}`,
    priority: 'none',
    position: number,
    dueDate: null,
    version: 1,
    completedAt: null,
    assignees: [],
    ...more,
  };
}

export function board(...cards: Card[]): Board {
  const columns = (['todo', 'done'] as const).map((id, position) => ({
    id,
    name: id,
    projectId: 'shop',
    category: id,
    position,
    wipLimit: null,
    tasks: cards.filter(({ columnId }) => columnId === id),
  }));
  return { columns };
}
