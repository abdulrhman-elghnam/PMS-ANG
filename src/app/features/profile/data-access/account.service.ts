import { Service, inject } from '@angular/core';
import type { Profile } from '@core/auth/profile.model';
import { Session } from '@core/auth/session.service';
import { Server } from '@core/http/server.service';

@Service()
export class Account {
  private readonly server = inject(Server);
  private readonly session = inject(Session);

  async rename(fullName: string) {
    this.session.me.set(await this.server.patch<Profile>('/me', { fullName }));
  }

  async changePicture(file: File) {
    const body = new FormData();
    body.append('file', file);
    this.session.me.set(await this.server.put<Profile>('/me/avatar', body));
  }

  async removePicture() {
    this.session.me.set(await this.server.patch<Profile>('/me', { avatarUrl: null }));
  }
}
