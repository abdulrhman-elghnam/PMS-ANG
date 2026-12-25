import { Service, type Signal, signal } from '@angular/core';

@Service()
export class Screen {
  readonly phone = matching('(width < 48rem)');
  readonly narrow = matching('(width < 64rem)');
}

function matching(query: string): Signal<boolean> {
  const list = matchMedia(query);
  const matches = signal(list.matches);
  list.addEventListener('change', (change) => matches.set(change.matches));
  return matches;
}
