import { Dialog as CdkDialog, DialogRef } from '@angular/cdk/dialog';
import { createGlobalPositionStrategy } from '@angular/cdk/overlay';
import type { ComponentType } from '@angular/cdk/portal';
import { Injector, Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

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
