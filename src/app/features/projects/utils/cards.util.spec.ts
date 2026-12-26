import { board, card, person } from '../testing/test-data';
import { NO_FILTER, matches, positionAt, withCard, withColumn, withoutCard } from './cards.util';

describe('cards', () => {
  it('match when every part of the filter fits', () => {
    const omar = person('Omar Nasser');
    const task = card(142, 'todo', {
      title: 'Checkout fails',
      assignees: [omar],
      priority: 'high',
    });

    expect(matches(task, NO_FILTER)).toBe(true);
    expect(matches(task, { ...NO_FILTER, search: ' shop-142 ' })).toBe(true);
    expect(matches(task, { ...NO_FILTER, search: 'CHECKOUT', assigneeId: omar.id })).toBe(true);
    expect(matches(task, { ...NO_FILTER, search: 'checkout', priority: 'low' })).toBe(false);
    expect(matches(task, { ...NO_FILTER, columnId: 'done' })).toBe(false);
  });

  it('go to the column and place they name', () => {
    const before = board(card(1, 'todo'), card(2, 'todo'), card(3, 'done'), card(4, 'done'));
    const [todo, done] = withCard(before, card(1, 'done', { position: 3.5 })).columns;

    expect(todo.tasks.map(({ number }) => number)).toEqual([2]);
    expect(done.tasks.map(({ number }) => number)).toEqual([3, 1, 4]);
  });

  it('stay in their column when the column changes', () => {
    const before = board(card(1, 'todo'));
    const { columns } = withColumn(before, { ...before.columns[0], name: 'Next', position: 9 });

    expect(columns.map(({ name }) => name)).toEqual(['done', 'Next']);
    expect(columns[1].tasks).toHaveLength(1);
    expect(withoutCard({ columns }, '1').columns[1].tasks).toHaveLength(0);
  });
});

describe('positionAt', () => {
  const all = [card(1, 'todo'), card(2, 'todo'), card(3, 'todo'), card(4, 'todo')];

  it('is before the first, between two, or after the last', () => {
    expect(positionAt(all, all, 0)).toBeLessThan(1);
    expect(positionAt(all, all, 2)).toBe(2.5);
    expect(positionAt(all, all, 4)).toBeGreaterThan(4);
    expect(positionAt([], [], 0)).toBe(1);
  });

  it('stays next to the shown card when a filter hides others', () => {
    const shown = [all[0], all[3]];

    expect(positionAt(all, shown, 1)).toBe(1.5);
    expect(positionAt(all, shown, 0)).toBeLessThan(1);
    expect(positionAt(all, shown, 2)).toBeGreaterThan(4);
  });
});
