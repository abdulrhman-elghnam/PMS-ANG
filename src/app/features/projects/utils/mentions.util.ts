import type { Person } from '@core/http/api.model';

const MOST_SHOWN = 6;
const MOST_MENTIONS = 50;

export function askedFor(textBeforeCaret: string): string | undefined {
  return textBeforeCaret.match(/(?:^|[\s(])@([^\s@]*)$/u)?.[1];
}

export function peopleFor(asked: string, people: readonly Person[]): Person[] {
  const start = asked.toLowerCase();
  return people
    .filter(({ fullName }) =>
      fullName
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.startsWith(start)),
    )
    .slice(0, MOST_SHOWN);
}

export function mentionsIn(body: string, people: readonly Person[]): string[] {
  let rest = body;
  const mentioned = [...people]
    .sort((one, other) => other.fullName.length - one.fullName.length)
    .filter(({ fullName }) => {
      const before = rest;
      rest = rest.replaceAll(`@${fullName}`, ' ');
      return rest !== before;
    });
  return mentioned.slice(0, MOST_MENTIONS).map(({ id }) => id);
}
