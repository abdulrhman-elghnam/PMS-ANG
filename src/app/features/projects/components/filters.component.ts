import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Language } from '@core/language/language.service';
import { type Choice, Select } from '@shared/components/select.component';
import { PRIORITIES } from '@shared/models/card.model';
import { CurrentProject } from '../data-access/current-project.service';
import { Tasks } from '../data-access/tasks.service';
import type { Filter } from '../utils/cards.util';

@Component({
  selector: 'app-filters',
  imports: [LucideSearch, Select],
  host: { class: 'flex flex-wrap items-center gap-2' },
  template: `
    <label class="relative flex items-center max-md:w-full">
      <span class="sr-only">{{ text().project.search }}</span>
      <svg lucideSearch size="16" class="pointer-events-none absolute start-2.5 text-ink-3"></svg>
      <input
        #search
        type="search"
        dir="auto"
        maxlength="200"
        class="h-10 w-full rounded-lg border border-line bg-sunken ps-8 pe-2 text-base placeholder:text-ink-3 focus-visible:-outline-offset-1 md:h-8 md:w-40 md:text-sm lg:w-55"
        [placeholder]="text().project.search"
        [value]="current.filter().search"
        (input)="set('search', search.value)"
      />
    </label>
    @for (list of lists(); track list.field) {
      <app-select
        kind="filter"
        [label]="list.label"
        [empty]="list.label"
        [choices]="list.choices"
        [value]="current.filter()[list.field]"
        (chosen)="set(list.field, $event)"
      />
    }
  `,
})
export class Filters {
  protected readonly current = inject(CurrentProject);
  private readonly tasks = inject(Tasks);
  protected readonly text = inject(Language).text;

  readonly withColumn = input(false, { transform: booleanAttribute });

  protected readonly lists = computed(() => {
    const { fields, priorities, project } = this.text();
    const lists: { field: keyof Filter; label: string; choices: Choice[] }[] = [
      {
        field: 'assigneeId',
        label: fields.assignee,
        choices: [
          { value: '', text: project.anyone },
          ...this.current.people().map(({ id, fullName }) => ({ value: id, text: fullName })),
        ],
      },
      {
        field: 'priority',
        label: fields.priority,
        choices: [
          { value: '', text: project.anyPriority },
          ...[...PRIORITIES].reverse().map((value) => ({ value, text: priorities[value] })),
        ],
      },
    ];
    if (!this.withColumn()) return lists;
    const columns = this.tasks.columns().map(({ id, name }) => ({ value: id, text: name }));
    const choices = [{ value: '', text: project.anyColumn }, ...columns];
    return [{ field: 'columnId' as const, label: fields.column, choices }, ...lists];
  });

  protected set(field: keyof Filter, value: string) {
    this.current.filter.update((filter) => ({ ...filter, [field]: value }));
  }
}
