import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Language } from '../language/language.service';
import { problemOf } from './problem.util';

export type Query = Record<string, string | number | boolean>;

@Service()
export class Server {
  private readonly http = inject(HttpClient);
  private readonly language = inject(Language);

  get<T>(path: string, params?: Query) {
    return this.send<T>('GET', path, undefined, params);
  }

  post<T = null>(path: string, body: unknown = {}) {
    return this.send<T>('POST', path, body);
  }

  put<T = null>(path: string, body: unknown = {}) {
    return this.send<T>('PUT', path, body);
  }

  patch<T>(path: string, body: unknown) {
    return this.send<T>('PATCH', path, body);
  }

  delete(path: string, params?: Query) {
    return this.send<null>('DELETE', path, undefined, params);
  }

  async download(path: string): Promise<void> {
    const answer = await this.run(
      firstValueFrom(this.http.get(path, { observe: 'response', responseType: 'blob' })),
    );
    const name = answer.headers.get('Content-Disposition')?.match(/filename="?([^";]+)/)?.[1];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(answer.body ?? new Blob());
    link.download = name ?? 'report.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }

  private send<T>(method: string, path: string, body?: unknown, params?: Query): Promise<T> {
    return this.run(firstValueFrom(this.http.request<T>(method, path, { body, params })));
  }

  private async run<T>(answer: Promise<T>): Promise<T> {
    try {
      return await answer;
    } catch (error) {
      throw problemOf(error, this.language.text());
    }
  }
}
