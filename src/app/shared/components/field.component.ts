import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { Component, computed, inject, input, signal } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { Language } from '@core/language/language.service';
import { errorText } from '../utils/rules.util';

const TYPES = {
  text: 'text',
  email: 'email',
  password: 'password',
  code: 'text',
  digits: 'text',
};

let last = 0;

@Component({
  selector: 'app-field',
  imports: [CdkTextareaAutosize, FormField],
  host: { class: 'flex min-w-0 flex-1 flex-col gap-1.5' },
  template: `
    <label class="font-medium" [for]="id">{{ label() }}</label>
    @if (rows(); as rows) {
      <textarea
        cdkTextareaAutosize
        class="box h-auto resize-none py-2.5"
        dir="auto"
        [id]="id"
        [cdkAutosizeMinRows]="rows"
        [cdkAutosizeMaxRows]="12"
        [formField]="field()"
        [placeholder]="placeholder()"
        [attr.aria-describedby]="descriptions()"
      ></textarea>
    } @else {
      <span class="relative">
        <input
          class="box"
          autocapitalize="off"
          spellcheck="false"
          [class.border-red]="error()"
          [class.pe-16]="type() === 'password'"
          [class.text-lg]="type() === 'digits'"
          [class.tracking-widest]="type() === 'digits'"
          [class.rtl:text-right]="type() !== 'text'"
          [dir]="type() === 'text' ? 'auto' : 'ltr'"
          [id]="id"
          [type]="shown() ? 'text' : TYPES[type()]"
          [attr.inputmode]="type() === 'digits' ? 'numeric' : null"
          [autocomplete]="autocomplete()"
          [formField]="field()"
          [placeholder]="placeholder()"
          [attr.aria-invalid]="error() ? true : null"
          [attr.aria-describedby]="descriptions()"
        />
        @if (type() === 'password') {
          <button
            type="button"
            class="absolute inset-y-0 end-0 rounded-lg px-3 text-xs font-medium text-ink-2"
            [attr.aria-pressed]="shown()"
            (click)="shown.set(!shown())"
          >
            {{ shown() ? text().hide : text().show }}
          </button>
        }
      </span>
    }
    @if (hint(); as hint) {
      <p class="text-xs" [class]="error() ? 'text-red-ink' : 'text-ink-2'" [id]="id + '-hint'">
        {{ hint }}
      </p>
    }
  `,
})
export class Field {
  protected readonly text = inject(Language).text;
  protected readonly TYPES = TYPES;
  protected readonly id = `field-${++last}`;
  protected readonly shown = signal(false);

  readonly label = input.required<string>();
  readonly field = input.required<FieldTree<string>>();
  readonly type = input<keyof typeof TYPES>('text');
  readonly help = input('');
  readonly describedBy = input('');
  readonly placeholder = input('');
  readonly autocomplete = input<AutoFill>('off');
  readonly rows = input(0);

  protected readonly error = computed(() => {
    const state = this.field()();
    const [first] = state.errors();
    return state.touched() && first ? errorText(first, this.text()) : '';
  });
  protected readonly hint = computed(() => this.error() || this.help());
  protected readonly descriptions = computed(
    () => [this.describedBy(), this.hint() && `${this.id}-hint`].filter(Boolean).join(' ') || null,
  );
}
