import type { Person } from '@core/http/api.model';

export function personColor(id: string): string {
  let sum = 0;
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return `var(--color-person-${(sum % 6) + 1})`;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = letterOf(words[0]);
  if (words.length === 1 || /\p{Script=Arabic}/u.test(first)) return first;
  return first + letterOf(words[words.length - 1]);
}

export function firstName(person: Person): string {
  return person.fullName.trim().split(/\s+/)[0];
}

function letterOf(word: string): string {
  return ([...word][0] ?? '').toUpperCase();
}
