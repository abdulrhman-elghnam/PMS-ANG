import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Live } from '@core/http/live.service';
import { type Pages, loadPages } from '@core/http/load.util';
import type { AssignedTask } from '../models/assigned-task.model';

export function loadMyTasks(completed: () => boolean): Pages<AssignedTask> {
  const pages = loadPages<AssignedTask>(() => ({
    path: '/me/tasks',
    query: { completed: completed() },
  }));
  inject(Live)
    .news.pipe(takeUntilDestroyed())
    .subscribe(() => pages.first.reload());
  return pages;
}
