import { Component, computed, inject, signal } from '@angular/core';
import { Language } from '../language/language';
import { Avatar } from '../parts/avatar';
import { Messages } from '../server/messages';
import { Server } from '../server/server';
import { Session } from '../server/session';
import type { Profile } from '../server/types';

const MOST_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-picture',
  imports: [Avatar],
  host: { class: 'flex flex-wrap items-center gap-4' },
  template: `
    <app-avatar size="l" [person]="me()" />
    <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="picker.click()">
      {{ text().profile.upload }}
    </button>
    <input
      #picker
      type="file"
      accept="image/jpeg,image/png"
      hidden
      (change)="upload(picker.files?.item(0)); picker.value = ''"
    />
    @if (me()?.avatarUrl) {
      <button type="button" class="btn btn-quiet" [disabled]="busy()" (click)="remove()">
        {{ text().remove }}
      </button>
    }
  `,
})
export class Picture {
  private readonly messages = inject(Messages);
  private readonly server = inject(Server);
  private readonly session = inject(Session);
  protected readonly text = inject(Language).text;
  protected readonly me = computed(() => this.session.me() ?? null);
  protected readonly busy = signal(false);

  protected upload(file: File | null | undefined) {
    if (!file) return;
    if (file.size > MOST_BYTES) {
      this.messages.problem(this.text().profile.pictureTooLarge);
      return;
    }
    const body = new FormData();
    body.append('file', file);
    void this.save(() => this.server.put<Profile>('/me/avatar', body));
  }

  protected remove() {
    void this.save(() => this.server.patch<Profile>('/me', { avatarUrl: null }));
  }

  private async save(work: () => Promise<Profile>) {
    this.busy.set(true);
    await this.messages.attempt(async () => this.session.me.set(await work()));
    this.busy.set(false);
  }
}
