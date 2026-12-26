import { Service, inject, signal } from '@angular/core';
import { Subject, filter } from 'rxjs';
import { API_URL } from '../config/api-url.token';
import { Server } from './server.service';

const LONGEST_WAIT = 30_000;

export interface LiveEvent {
  type: string;
  projectId?: string;
  actorId?: string;
  data?: unknown;
}

@Service()
export class Live {
  private readonly apiUrl = inject(API_URL);
  private readonly server = inject(Server);
  private socket: WebSocket | undefined;
  private project: string | null = null;
  private failures = 0;
  private opened = false;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private warning: ReturnType<typeof setTimeout> | undefined;

  readonly events = new Subject<LiveEvent>();
  readonly news = this.events.pipe(
    filter(({ type }) => type === 'notification.created' || type === 'reconnected'),
  );
  readonly offline = signal(false);

  start() {
    if (this.socket || this.retry) return;
    void this.connect();
    window.addEventListener('online', () => this.hurry());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.hurry();
    });
  }

  watch(project: string | null) {
    if (this.project === project) return;
    this.project = project;
    this.sendProject();
  }

  private async connect() {
    this.retry = undefined;
    try {
      const { ticket } = await this.server.post<{ ticket: string }>('/ws/tickets');
      const address = new URL(`${this.apiUrl}/ws`, document.baseURI);
      address.protocol = address.protocol.replace('http', 'ws');
      address.searchParams.set('ticket', ticket);
      this.listen(new WebSocket(address));
    } catch {
      this.waitAndRetry();
    }
  }

  private listen(socket: WebSocket) {
    this.socket = socket;
    socket.onopen = () => {
      this.failures = 0;
      clearTimeout(this.warning);
      this.warning = undefined;
      this.offline.set(false);
      if (this.project) this.sendProject();
      if (this.opened) this.events.next({ type: 'reconnected' });
      this.opened = true;
    };
    socket.onmessage = (message: MessageEvent<string>) =>
      this.events.next(JSON.parse(message.data) as LiveEvent);
    socket.onclose = () => {
      this.socket = undefined;
      this.waitAndRetry();
    };
  }

  private waitAndRetry() {
    this.warning ??= setTimeout(() => this.offline.set(true), 4_000);
    const wait = Math.min(1_000 * 2 ** this.failures++, LONGEST_WAIT) * (0.75 + Math.random() / 2);
    this.retry = setTimeout(() => void this.connect(), wait);
  }

  private hurry() {
    if (!this.retry) return;
    clearTimeout(this.retry);
    void this.connect();
  }

  private sendProject() {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ projectId: this.project }));
    }
  }
}
