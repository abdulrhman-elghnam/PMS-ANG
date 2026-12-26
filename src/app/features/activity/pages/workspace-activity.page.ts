import { Component, inject } from '@angular/core';
import { Language } from '@core/language/language.service';
import { Workspaces } from '@core/workspace/workspaces.service';
import { PageTop } from '@shared/components/page-top.component';
import { EventList } from '../components/event-list.component';
import { loadEntries } from '../data-access/entries.util';
import { Names } from '../data-access/names.service';

@Component({
  selector: 'app-workspace-activity',
  imports: [EventList, PageTop],
  providers: [Names],
  template: `
    <app-page-top [heading]="text().nav.activity" />
    <app-event-list [pages]="pages" [nameOf]="names.of" />
  `,
})
export default class WorkspaceActivityPage {
  private readonly workspaces = inject(Workspaces);
  protected readonly names = inject(Names);
  protected readonly text = inject(Language).text;

  protected readonly pages = loadEntries(() => this.workspaces.path());
}
