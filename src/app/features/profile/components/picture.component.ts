import { Component, computed, inject, signal } from '@angular/core';
import { Session } from '@core/auth/session.service';
import { Language } from '@core/language/language.service';
import { Messages } from '@core/ui/messages.service';
import { Avatar } from '@shared/components/avatar.component';
import { Account } from '../data-access/account.service';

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
  private readonly account = inject(Account);
  private readonly messages = inject(Messages);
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
    void this.save(() => this.account.changePicture(file));
  }

  protected remove() {
    void this.save(() => this.account.removePicture());
  }

  private async save(work: () => Promise<void>) {
    this.busy.set(true);
    await this.messages.attempt(work);
    this.busy.set(false);
  }
}
