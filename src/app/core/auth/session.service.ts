import { Service, inject, signal } from '@angular/core';
import { API_URL } from '../config/api-url.token';
import { Problem, problemOf } from '../http/problem.util';
import { Server } from '../http/server.service';
import { Language } from '../language/language.service';
import type { Profile } from './profile.model';

interface Answer {
  accessToken: string;
}

export interface Registration {
  fullName: string;
  email: string;
  password: string;
  code: string;
}

export interface PasswordReset {
  email: string;
  newPassword: string;
  code: string;
}

@Service()
export class Session {
  private readonly server = inject(Server);
  private readonly language = inject(Language);
  private readonly api = inject(API_URL);
  private started: Promise<boolean> | undefined;
  private renewal: Promise<boolean> | undefined;

  readonly me = signal<Profile | undefined>(undefined);
  readonly unreachable = signal<{ text: string; retry: () => void } | undefined>(undefined);
  token = '';

  start(): Promise<boolean> {
    return (this.started ??= this.restore());
  }

  async signIn(email: string, password: string) {
    await this.open(await this.server.post<Answer>('/auth/login', { email, password }));
  }

  googleAddress(next = '/') {
    return `${this.api}/auth/google?next=${encodeURIComponent(next)}`;
  }

  sendRegisterCode(email: string) {
    return this.server.post('/auth/register/code', { email });
  }

  async register(account: Registration) {
    await this.open(await this.server.post<Answer>('/auth/register', account));
  }

  sendPasswordCode(email: string) {
    return this.server.post('/auth/password/code', { email });
  }

  async resetPassword(reset: PasswordReset) {
    await this.open(await this.server.put<Answer>('/auth/password', reset));
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const answer = await this.server.put<Answer>('/me/password', { currentPassword, newPassword });
    this.token = answer.accessToken;
  }

  async signOut(next = 'sign-in') {
    await this.server.post('/auth/logout');
    location.assign(next);
  }

  renew(): Promise<boolean> {
    return (this.renewal ??= this.refresh().finally(() => (this.renewal = undefined)));
  }

  async insist<T>(work: () => Promise<T>): Promise<T> {
    for (;;) {
      try {
        return await work();
      } catch (error) {
        const text = problemOf(error, this.language.text()).message;
        await new Promise<void>((retry) => this.unreachable.set({ text, retry }));
        this.unreachable.set(undefined);
      }
    }
  }

  private restore(): Promise<boolean> {
    return this.insist(async () => {
      if (!(await this.renew())) return false;
      this.me.set(await this.server.get<Profile>('/me'));
      return true;
    });
  }

  private async open(answer: Answer) {
    this.token = answer.accessToken;
    this.me.set(await this.server.get<Profile>('/me'));
    this.started = Promise.resolve(true);
  }

  private async refresh(): Promise<boolean> {
    try {
      this.token = (await this.server.post<Answer>('/auth/refresh')).accessToken;
      return true;
    } catch (error) {
      if (!(error instanceof Problem) || error.status !== 401) throw error;
      if (this.me()) this.end();
      return false;
    }
  }

  private end() {
    const next = encodeURIComponent(location.pathname + location.search);
    location.assign(`sign-in?ended=1&next=${next}`);
  }
}
