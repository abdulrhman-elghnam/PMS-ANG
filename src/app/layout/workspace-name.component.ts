import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Language } from '@core/language/language.service';
import type { Workspace } from '@core/workspace/workspace.model';

@Component({
  selector: 'app-workspace-name',
  host: { class: 'flex min-w-0 flex-1 items-center gap-2.5' },
  template: `
    <span
      class="grid size-8 shrink-0 place-items-center rounded-lg font-semibold"
      [class]="light() ? 'bg-on-pine text-base text-pine' : 'bg-pine text-on-pine'"
      aria-hidden="true"
    >
      {{ letter() }}
    </span>
    <span class="min-w-0 flex-1">
      <span class="one-line font-medium">
        <bdi>{{ workspace().name }}</bdi>
      </span>
      <span class="one-line text-xs" [class]="light() ? 'text-on-pine-2' : 'text-ink-2'">
        <bdi>{{ language.role(workspace().role.name) }}</bdi>
      </span>
    </span>
  `,
})
export class WorkspaceName {
  protected readonly language = inject(Language);

  readonly workspace = input.required<Workspace>();
  readonly light = input(false, { transform: booleanAttribute });

  protected readonly letter = computed(() =>
    ([...this.workspace().name.trim()][0] ?? '').toUpperCase(),
  );
}
