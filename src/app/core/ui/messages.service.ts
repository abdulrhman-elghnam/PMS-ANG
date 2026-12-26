import { Service, inject, signal } from '@angular/core';
import { problemOf } from '../http/problem.util';
import { Language } from '../language/language.service';

export interface Action {
  label: string;
  run: () => void;
}

export interface Message {
  id: number;
  kind: 'problem' | 'note';
  text: string;
  action?: Action;
}

@Service()
export class Messages {
  private readonly language = inject(Language);
  private last = 0;

  readonly list = signal<readonly Message[]>([]);

  note(text: string, action?: Action) {
    this.add({ id: ++this.last, kind: 'note', text, action }, action ? 10_000 : 5_000);
  }

  problem(error: unknown, action?: Action) {
    const text = typeof error === 'string' ? error : problemOf(error, this.language.text()).message;
    this.add({ id: ++this.last, kind: 'problem', text, action }, 15_000);
  }

  close(id: number) {
    this.list.update((list) => list.filter((message) => message.id !== id));
  }

  async attempt(work: () => Promise<unknown>): Promise<boolean> {
    try {
      await work();
      return true;
    } catch (error) {
      this.problem(error);
      return false;
    }
  }

  private add(message: Message, time: number) {
    this.list.update((list) => [...list.filter((other) => other.text !== message.text), message]);
    setTimeout(() => this.close(message.id), time);
  }
}
