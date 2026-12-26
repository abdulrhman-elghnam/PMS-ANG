import { Component, computed, input } from '@angular/core';

const MOST = 24;

@Component({
  selector: 'app-slots',
  host: { class: 'flex w-full gap-1', 'aria-hidden': 'true' },
  template: `
    @for (look of slots(); track $index) {
      <span class="h-1 min-w-0 flex-1 rounded-full" [class]="look"></span>
    }
  `,
})
export class Slots {
  readonly count = input.required<number>();
  readonly limit = input.required<number | null>();

  protected readonly slots = computed(() => slotsFor(this.count(), this.limit()));
}

export function slotsFor(count: number, limit: number | null): string[] {
  if (!limit) return ['bg-edge/45'];
  const total = Math.max(count, limit);
  const scale = Math.min(1, MOST / total);
  return Array.from({ length: Math.round(total * scale) }, (_, index) => {
    const place = index / scale;
    if (place >= limit) return 'bg-red';
    if (count >= limit) return 'bg-amber';
    return place < count ? 'bg-brand' : 'bg-edge/45';
  });
}
