import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { LucideCalendar, LucideX } from '@lucide/angular';
import { Dates } from '@core/language/dates.service';
import { Language } from '@core/language/language.service';

let last = 0;

@Component({
  selector: 'app-date-field',
  imports: [LucideCalendar, LucideX],
  host: { class: 'flex min-w-0 flex-col gap-1.5' },
  template: `
    @if (heading(); as heading) {
      <label class="font-medium" [for]="id">{{ heading }}</label>
    }
    <span
      class="relative flex items-center gap-2 outline-brand has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-1"
      [class]="
        heading()
          ? 'h-10 rounded-lg border border-edge bg-panel ps-3 pe-1'
          : '-mx-2 h-8 rounded-lg ps-2 hover:bg-sunken'
      "
    >
      <svg lucideCalendar size="16" class="shrink-0" [class]="look()"></svg>
      <span class="min-w-0 flex-1 truncate" [class]="value() ? look() : 'text-ink-3'">
        {{ shown() || (value() ? dates.full(value()) : text().task.noDate) }}
      </span>
      <input
        #picker
        type="date"
        max="9999-12-31"
        class="absolute inset-0 size-full cursor-pointer rounded-lg bg-panel ps-9 pe-2 text-base md:text-sm"
        [class.opacity-0]="!typing()"
        [id]="id"
        [value]="value()"
        [disabled]="disabled()"
        [attr.aria-label]="heading() ? null : text().fields.dueDate"
        (click)="picker.showPicker()"
        (keydown)="type($event, picker)"
        (change)="typing() || choose(picker.value)"
        (blur)="finish(picker)"
      />
      @if (value() && !typing() && !disabled()) {
        <button
          type="button"
          class="btn-icon relative"
          [attr.aria-label]="text().task.clearDate"
          (click)="choose('')"
        >
          <svg lucideX size="16"></svg>
        </button>
      }
    </span>
  `,
})
export class DateField implements FormValueControl<string> {
  protected readonly dates = inject(Dates);
  protected readonly text = inject(Language).text;
  protected readonly id = `date-${++last}`;
  protected readonly typing = signal(false);

  readonly value = model('');
  readonly heading = input('');
  readonly shown = input('');
  readonly tone = input('');
  readonly disabled = input(false);
  readonly touch = output();
  readonly chosen = output<string>();

  protected readonly look = computed(() => this.tone() || 'text-ink');

  protected type(event: KeyboardEvent, picker: HTMLInputElement) {
    if (event.key === 'Enter' && this.typing()) {
      event.preventDefault();
      this.finish(picker);
    } else if (/^[\d/.-]$|^Arrow|^Backspace$|^Delete$/.test(event.key)) {
      this.typing.set(true);
    }
  }

  protected choose(day: string) {
    if (day === this.value()) return;
    this.value.set(day);
    this.chosen.emit(day);
  }

  protected finish(picker: HTMLInputElement) {
    if (this.typing()) {
      this.typing.set(false);
      if (picker.validity.valid) this.choose(picker.value);
      else picker.value = this.value();
    }
    this.touch.emit();
  }
}
