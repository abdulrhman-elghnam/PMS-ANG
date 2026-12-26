import { Component, inject } from '@angular/core';
import { Language } from '@core/language/language.service';
import { pageTitle } from '@shared/utils/page-title.util';
import { Sidebar } from './sidebar.component';

@Component({
  selector: 'app-more',
  imports: [Sidebar],
  template: `
    <h1 class="sr-only" tabindex="-1">{{ text().nav.more }}</h1>
    <app-sidebar short class="min-h-0 flex-1" />
  `,
})
export default class MorePage {
  protected readonly text = inject(Language).text;

  constructor() {
    pageTitle(() => [this.text().nav.more]);
  }
}
