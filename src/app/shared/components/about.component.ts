import { Component, input } from '@angular/core';

@Component({
  selector: 'app-about',
  host: {
    class: 'flex gap-x-10 gap-y-4 border-line not-first:border-t not-first:pt-7 max-lg:flex-col',
  },
  template: `
    <div class="w-75 max-w-full shrink-0 pt-0.5">
      <h2 class="text-base font-semibold">{{ heading() }}</h2>
      <p class="mt-1 text-ink-2">{{ details() }}</p>
    </div>
    <div class="flex w-full max-w-140 flex-col items-start gap-4"><ng-content /></div>
  `,
})
export class About {
  readonly heading = input.required<string>();
  readonly details = input.required<string>();
}
