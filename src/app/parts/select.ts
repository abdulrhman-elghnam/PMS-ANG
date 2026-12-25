import { Component, computed, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { LucideChevronDown, LucideLock } from '@lucide/angular';

export interface Choice {
  value: string;
  text: string;
}

const LOOKS = {
  box: 'h-10 gap-2 rounded-lg border border-edge bg-panel px-3',
  small: 'h-8 gap-1.5 rounded-lg border border-edge bg-panel px-2.5',
  filter: 'h-8 gap-1.5 rounded-lg border border-line bg-panel px-2.5 text-ink-2',
  plain: '-mx-2 h-8 gap-2 rounded-lg px-2 hover:bg-sunken',
};

let last = 0;

@Component({
  selector: 'app-select',
  imports: [LucideChevronDown, LucideLock],
  host: { class: 'flex min-w-0 flex-col gap-1.5' },
  template: `
    @if (heading(); as heading) {
      <label class="font-medium" [for]="id">{{ heading }}</label>
    }
    <span
      class="relative flex items-center outline-brand has-focus-visible:outline-2 has-focus-visible:-outline-offset-1"
      [class]="locked() ? 'h-8 gap-1.5 px-2.5 text-ink-2' : look()"
    >
      <ng-content />
      <span
        class="min-w-0 flex-1 truncate text-start"
        [class.text-ink-3]="!value() && kind() === 'box'"
      >
        <bdi>{{ current() }}</bdi>
      </span>
      @if (locked()) {
        <svg lucideLock size="14" class="shrink-0 text-ink-3"></svg>
      } @else {
        <svg lucideChevronDown size="16" class="shrink-0 text-ink-3"></svg>
        <select
          class="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
          [id]="id"
          [disabled]="disabled()"
          [attr.aria-label]="heading() ? null : label()"
          (change)="choose($event)"
          (blur)="touch.emit()"
        >
          @for (choice of choices(); track choice.value) {
            <option [value]="choice.value" [selected]="choice.value === value()">
              {{ choice.text }}
            </option>
          }
        </select>
      }
    </span>
    @if (help(); as help) {
      <p class="text-xs text-ink-2">{{ help }}</p>
    }
  `,
})
export class Select implements FormValueControl<string> {
  protected readonly id = `select-${++last}`;

  readonly value = model('');
  readonly choices = input.required<readonly Choice[]>();
  readonly heading = input('');
  readonly label = input('');
  readonly empty = input('');
  readonly help = input('');
  readonly kind = input<keyof typeof LOOKS>('box');
  readonly locked = input(false);
  readonly disabled = input(false);
  readonly touch = output();
  readonly chosen = output<string>();

  protected readonly look = computed(() => LOOKS[this.kind()]);
  protected readonly current = computed(() => {
    if (!this.value() && this.empty()) return this.empty();
    return this.choices().find((choice) => choice.value === this.value())?.text ?? '';
  });

  protected choose(event: Event) {
    const { value } = event.target as HTMLSelectElement;
    this.value.set(value);
    this.chosen.emit(value);
  }
}
