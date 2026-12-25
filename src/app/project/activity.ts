import { Component, inject } from '@angular/core';
import { EventList } from '../parts/event-list';
import { loadPages } from '../server/load';
import type { Entry } from '../server/types';
import { CurrentProject } from './current-project';
import { Tasks } from './tasks';

@Component({
  selector: 'app-project-activity',
  imports: [EventList],
  template: `<app-event-list inProject [pages]="pages" [nameOf]="nameOf" />`,
})
export default class ProjectActivity {
  private readonly current = inject(CurrentProject);
  private readonly tasks = inject(Tasks);

  protected readonly pages = loadPages<Entry>(() => {
    const path = this.current.path('/activity');
    return path ? { path } : undefined;
  });

  protected readonly nameOf = (id: string) =>
    this.tasks.columns().find((column) => column.id === id)?.name;
}
