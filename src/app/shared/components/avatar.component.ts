import { booleanAttribute, Component, computed, input } from '@angular/core';
import type { Person } from '@core/http/api.model';
import { initials, personColor } from '../utils/people.util';

const SIZES = { s: 'size-6 text-xs', m: 'size-8 text-xs', l: 'size-16 text-xl' };

@Component({
  selector: 'app-avatar',
  host: {
    class:
      'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--person) font-medium text-on-brand select-none',
    '[class]': 'look()',
    '[style.--person]': 'color()',
    '[attr.role]': 'named() ? "img" : null',
    '[attr.aria-label]': 'named() ? person()?.fullName : null',
    '[attr.title]': 'named() ? person()?.fullName : null',
    '[attr.aria-hidden]': 'named() ? null : true',
  },
  template: `
    @if (person()?.avatarUrl; as address) {
      <img [src]="address" alt="" class="size-full object-cover" />
    } @else {
      {{ letters() }}
    }
  `,
})
export class Avatar {
  readonly person = input.required<Person | null>();
  readonly size = input<keyof typeof SIZES>('s');
  readonly named = input(false, { transform: booleanAttribute });

  protected readonly look = computed(() => SIZES[this.size()]);
  protected readonly letters = computed(() => initials(this.person()?.fullName ?? '?'));
  protected readonly color = computed(() => {
    const person = this.person();
    return person ? personColor(person.id) : 'var(--color-ink-3)';
  });
}
