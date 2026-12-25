import { DestroyRef, type WritableSignal, inject } from '@angular/core';

export function countdown(seconds: WritableSignal<number>) {
  const timer = setInterval(() => {
    if (seconds() > 0) seconds.update((left) => left - 1);
  }, 1_000);
  inject(DestroyRef).onDestroy(() => clearInterval(timer));
}
