import { Component, inject } from '@angular/core';
import { Language } from './language/language';
import { Notice } from './parts/notice';
import { Live } from './server/live';
import { type Message, Messages } from './server/messages';

@Component({
  selector: 'app-message-list',
  imports: [Notice],
  host: {
    class:
      'pointer-events-none fixed inset-x-4 bottom-4 z-1100 mx-auto flex max-w-120 flex-col gap-2 max-md:bottom-24',
  },
  template: `
    @if (live.offline()) {
      <app-notice class="animate-rise shadow-popover" [message]="text().problems.live" />
    }
    @for (message of messages.list(); track message.id) {
      <app-notice
        class="pointer-events-auto animate-rise shadow-popover"
        [kind]="message.kind"
        [message]="message.text"
        [action]="message.action?.label"
        [closeLabel]="text().close"
        (act)="act(message)"
        (closed)="messages.close(message.id)"
      />
    }
  `,
})
export class MessageList {
  protected readonly text = inject(Language).text;
  protected readonly live = inject(Live);
  protected readonly messages = inject(Messages);

  protected act(message: Message) {
    this.messages.close(message.id);
    message.action?.run();
  }
}
