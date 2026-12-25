import { Dialog as CdkDialog, DialogRef } from '@angular/cdk/dialog';
import type { ComponentType } from '@angular/cdk/portal';
import { Component, Service, inject, input } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { firstValueFrom } from 'rxjs';
import { Language } from '../language/language';

@Service()
export class Dialogs {
  private readonly dialog = inject(CdkDialog);
  private last = 0;

  open<Result, Data = unknown>(
    content: ComponentType<unknown>,
    data?: Data,
    width = '30rem',
  ): Promise<Result | undefined> {
    const id = `dialog-${++this.last}`;
    const opened = this.dialog.open<Result, Data>(content, {
      id,
      data,
      width,
      maxWidth: 'calc(100vw - 2rem)',
      maxHeight: 'calc(100dvh - 2rem)',
      panelClass: 'dialog',
      backdropClass: 'backdrop',
      ariaLabelledBy: `${id}-title`,
      autoFocus: '.box, [data-focus]',
    });
    return firstValueFrom(opened.closed, { defaultValue: undefined });
  }
}

@Component({
  selector: 'app-dialog',
  imports: [LucideX],
  template: `
    <header class="flex min-h-15 items-center gap-2 py-2 ps-6 pe-3.5">
      <h2 class="min-w-0 flex-1 text-base font-semibold wrap-anywhere" [id]="ref.id + '-title'">
        {{ heading() }}
      </h2>
      <button type="button" class="btn-icon" [attr.aria-label]="text().close" (click)="ref.close()">
        <svg lucideX size="20"></svg>
      </button>
    </header>
    <div class="px-6 pt-1 pb-6"><ng-content /></div>
  `,
})
export class DialogFrame {
  protected readonly ref = inject(DialogRef);
  protected readonly text = inject(Language).text;

  readonly heading = input.required<string>();
}
