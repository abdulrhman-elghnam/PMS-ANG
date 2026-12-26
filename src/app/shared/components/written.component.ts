import { Component, computed, input } from '@angular/core';

export interface Part {
  kind: 'text' | 'link' | 'person';
  text: string;
}

@Component({
  selector: 'app-written',
  host: { class: 'block whitespace-pre-wrap wrap-anywhere', dir: 'auto' },
  template: `
    @for (part of parts(); track $index) {
      @switch (part.kind) {
        @case ('link') {
          <a
            class="link"
            target="_blank"
            rel="noopener noreferrer"
            [href]="part.text"
            [textContent]="part.text"
          ></a>
        }
        @case ('person') {
          <span class="font-medium text-brand-ink" [textContent]="part.text"></span>
        }
        @default {
          <span [textContent]="part.text"></span>
        }
      }
    }
  `,
})
export class Written {
  readonly text = input.required<string>();
  readonly names = input<readonly string[]>([]);

  protected readonly parts = computed(() => partsOf(this.text(), this.names()));
}

export function partsOf(text: string, names: readonly string[] = []): Part[] {
  const people = names
    .map((name) => `@${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
    .sort((one, other) => other.length - one.length);
  const parts: Part[] = [];
  let last = 0;
  for (const { 0: found, index } of text.matchAll(
    new RegExp(['https?://[^\\s<>"]+', ...people].join('|'), 'gu'),
  )) {
    const isPerson = found.startsWith('@');
    const part = isPerson ? found : withoutEnd(found);
    if (index > last) parts.push({ kind: 'text', text: text.slice(last, index) });
    parts.push({ kind: isPerson ? 'person' : 'link', text: part });
    last = index + part.length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

function withoutEnd(link: string): string {
  const end = link.replace(/[.,;:!?'»،؛؟]+$/u, '');
  return end.endsWith(')') && !end.includes('(') ? end.slice(0, -1) : end;
}
