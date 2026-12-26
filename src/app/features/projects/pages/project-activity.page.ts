import { Component, inject } from '@angular/core';
import { EventList, loadEntries } from '@features/activity';
import { CurrentProject } from '../data-access/current-project.service';
import { Tasks } from '../data-access/tasks.service';

@Component({
  selector: 'app-project-activity',
  imports: [EventList],
  template: `<app-event-list inProject [pages]="pages" [nameOf]="nameOf" />`,
})
export default class ProjectActivityPage {
  private readonly current = inject(CurrentProject);
  private readonly tasks = inject(Tasks);

  protected readonly pages = loadEntries(() => this.current.path());

  protected readonly nameOf = (id: string) =>
    this.tasks.columns().find((column) => column.id === id)?.name;
}
