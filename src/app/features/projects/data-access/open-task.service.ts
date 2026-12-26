import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Service, computed, effect, inject, untracked } from '@angular/core';
import { load } from '@core/http/load.util';
import type { Task } from '../models/task.model';
import { type TaskFields, Tasks } from './tasks.service';

@Service({ autoProvided: false })
export class OpenTask {
  private readonly tasks = inject(Tasks);

  readonly id = inject<string>(DIALOG_DATA);
  readonly card = computed(() => this.tasks.cards().find(({ id }) => id === this.id));
  readonly details = load<Task>(() => `/tasks/${this.id}`);

  constructor() {
    effect(() => {
      const version = this.card()?.version ?? 0;
      const isOld = this.details.hasValue() && this.details.value().version < version;
      if (isOld) untracked(() => this.details.reload());
    });
  }

  async save(changes: Partial<TaskFields>) {
    const card = this.card();
    if (card) this.details.set(await this.tasks.edit(card, changes));
  }
}
