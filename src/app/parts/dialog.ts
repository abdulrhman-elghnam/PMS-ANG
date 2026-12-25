import { Dialog as CdkDialog, DialogRef } from '@angular/cdk/dialog';
import { createGlobalPositionStrategy } from '@angular/cdk/overlay';
import type { ComponentType } from '@angular/cdk/portal';
import { Component, Injector, Service, booleanAttribute, inject, input } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { firstValueFrom } from 'rxjs';
import { Language } from '../language/language';
import type { Problem } from '../server/problem';
import { Notice } from './notice';

const menuClosed = Promise.resolve();

@Service()
export class Dialogs {
  private readonly dialog = inject(CdkDialog);
  private readonly injector = inject(Injector);
  private last = 0;

  async open<Result, Data = unknown>(
    content: ComponentType<unknown>,
    data?: Data,
    width = '30rem',
  ): Promise<Result | undefined> {
    await menuClosed;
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

  sheet(
    content: ComponentType<unknown>,
    data: string,
    name: string,
    injector: Injector,
  ): DialogRef {
    return this.dialog.open(content, {
      data,
      injector,
      width: 'min(40rem, 100vw)',
      height: '100dvh',
      panelClass: 'sheet',
      backdropClass: 'backdrop',
      positionStrategy: createGlobalPositionStrategy(this.injector).top('0').end('0'),
      ariaLabel: name,
      autoFocus: 'dialog',
      disableClose: true,
      closeOnNavigation: false,
    });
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
