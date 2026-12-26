import { DialogRef } from '@angular/cdk/dialog';
import { Component, booleanAttribute, inject, input } from '@angular/core';
import type { Problem } from '@core/http/problem.util';
import { Language } from '@core/language/language.service';
import { Notice } from './notice.component';

@Component({
  selector: 'app-dialog-actions',
  imports: [Notice],
  host: { class: 'flex flex-col gap-4' },
  template: `
    @if (problem(); as problem) {
      <app-notice role="alert" [message]="problem.message" />
    }
    <div class="flex justify-end gap-2 pt-2">
      <button type="button" class="btn btn-quiet" data-focus (click)="ref.close()">
        {{ text().cancel }}
      </button>
      <button
        type="submit"
        class="btn"
        [class]="danger() ? 'btn-danger' : 'btn-primary'"
        [disabled]="busy()"
      >
        {{ action() }}
      </button>
    </div>
  `,
})
export class DialogActions {
  protected readonly ref = inject(DialogRef);
  protected readonly text = inject(Language).text;

  readonly action = input.required<string>();
  readonly problem = input<Problem>();
  readonly busy = input(false);
  readonly danger = input(false, { transform: booleanAttribute });
}
