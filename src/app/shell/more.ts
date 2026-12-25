import { Component, inject } from '@angular/core';
import { Language } from '../language/language';
import { pageTitle } from '../parts/page-title';
import { Sidebar } from './sidebar';

@Component({
  selector: 'app-more',
  imports: [Sidebar],
  template: `
    <h1 class="sr-only" tabindex="-1">{{ text().nav.more }}</h1>
    <app-sidebar short class="min-h-0 flex-1" />
  `,
})
export default class More {
  protected readonly text = inject(Language).text;

  constructor() {
    pageTitle(() => [this.text().nav.more]);
  }
}
