import { Component, input } from '@angular/core';

@Component({
  selector: 'app-section',
  host: { class: 'block' },
  template: `
    <div class="mb-2.5 flex min-h-8 items-center gap-2">
      <h2 class="one-line flex-1 text-base font-semibold">
        <bdi>{{ heading() }}</bdi>
      </h2>
      <ng-content select="[actions]" />
    </div>
    <div class="panel"><ng-content /></div>
  `,
})
export class Section {
  readonly heading = input.required<string>();
}
