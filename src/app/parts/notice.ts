import { Component, input, output } from '@angular/core';
import { LucideCheck, LucideCircleAlert, LucideX } from '@lucide/angular';

@Component({
  selector: 'app-notice',
  imports: [LucideCheck, LucideCircleAlert, LucideX],
  host: {
    class: 'flex w-full items-start gap-2.5 rounded-lg px-3.5 py-3',
    '[class]': 'kind() === "problem" ? "bg-red-soft text-red-ink" : "bg-brand-soft text-brand-ink"',
  },
  template: `
    @if (kind() === 'problem') {
      <svg lucideCircleAlert size="20" class="shrink-0"></svg>
    } @else {
      <svg lucideCheck size="20" class="shrink-0"></svg>
    }
    <p class="min-w-0 flex-1 wrap-anywhere">{{ message() }}</p>
    @if (action(); as label) {
      <button
        type="button"
        class="shrink-0 rounded-sm font-medium underline underline-offset-2"
        (click)="act.emit()"
      >
        {{ label }}
      </button>
    }
    @if (closeLabel(); as label) {
      <button
        type="button"
        class="shrink-0 rounded-sm"
        [attr.aria-label]="label"
        (click)="closed.emit()"
      >
        <svg lucideX size="20"></svg>
      </button>
    }
  `,
})
export class Notice {
  readonly kind = input<'problem' | 'note'>('problem');
  readonly message = input.required<string>();
  readonly action = input<string>();
  readonly closeLabel = input<string>();
  readonly act = output();
  readonly closed = output();
}
