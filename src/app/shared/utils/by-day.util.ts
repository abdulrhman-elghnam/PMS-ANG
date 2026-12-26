export interface Day<T> {
  heading: string;
  items: T[];
}

export function byDay<T extends { createdAt: string }>(
  items: readonly T[],
  headingOf: (time: string) => string,
): Day<T>[] {
  const days: Day<T>[] = [];
  for (const item of items) {
    const heading = headingOf(item.createdAt);
    const last = days.at(-1);
    if (last?.heading === heading) last.items.push(item);
    else days.push({ heading, items: [item] });
  }
  return days;
}
