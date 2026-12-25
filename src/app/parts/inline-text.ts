import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { Component, computed, input, output, signal } from '@angular/core';

export interface Edited {
  before: string;
  after: string;
}

@Component({
  selector: 'app-inline-text',
  imports: [CdkTextareaAutosize],
  host: { class: 'flex min-w-0 flex-col' },
  template: `
    <textarea
      #box
      cdkTextareaAutosize
      rows="1"
      dir="auto"
      class="resize-none overflow-hidden rounded-lg px-2 py-1 text-ink transition-colors hover:bg-sunken focus:bg-transparent focus-visible:-outline-offset-1"
      [cdkAutosizeMinRows]="1"
      [attr.aria-label]="label()"
      [attr.maxlength]="most()"
      [value]="typed() ?? value()"
      (focus)="start()"
      (input)="typed.set(oneLine(box.value))"
      (keydown.enter)="stop($event, box)"
      (keydown.escape)="typed.set(undefined); stop($event, box)"
      (blur)="finish()"
    ></textarea>
  `,
})
export class InlineText {
  private before = '';

  readonly value = input.required<string>();
  readonly label = input.required<string>();
  readonly most = input.required<number>();
  readonly edited = output<Edited>();

  protected readonly typed = signal<string | undefined>(undefined);
  private readonly result = computed(() => this.typed()?.trim());

  protected oneLine(text: string): string {
    return text.replace(/\s*\n\s*/g, ' ');
  }

  protected start() {
    this.before = this.value();
    this.typed.set(this.before);
  }

  protected stop(event: Event, box: HTMLTextAreaElement) {
    if ((event as KeyboardEvent).isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    box.blur();
  }

  protected finish() {
    const after = this.result();
    this.typed.set(undefined);
    if (after && after !== this.before) this.edited.emit({ before: this.before, after });
  }
}
