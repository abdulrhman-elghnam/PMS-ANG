import { DOCUMENT, Service, inject } from '@angular/core';
import { Language } from '../language/language.service';
import { Messages } from './messages.service';

@Service()
export class Links {
  private readonly page = inject(DOCUMENT);
  private readonly messages = inject(Messages);
  private readonly text = inject(Language).text;

  full(address: string): string {
    return new URL(address, this.page.baseURI).href;
  }

  async copy(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      this.messages.note(this.text().task.linkCopied);
    } catch {
      this.messages.problem(this.text().problems.clipboard);
    }
  }
}
