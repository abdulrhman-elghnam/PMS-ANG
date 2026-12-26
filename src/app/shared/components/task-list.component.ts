import { Component, inject, input } from '@angular/core';
import { RouterLink, type UrlTree } from '@angular/router';
import { Screen } from '@core/ui/screen.service';
import type { Card, Category } from '../models/card.model';
import { Avatar } from './avatar.component';
import { Due } from './due.component';
import { PriorityMark } from './priority-mark.component';
import { Stage } from './stage.component';
import { TaskCard } from './task-card.component';

export interface TaskItem {
  task: Card;
  link: UrlTree;
  place: string;
  stage?: Category;
}

const MOST_PEOPLE = 2;

@Component({
  selector: 'app-task-list',
  imports: [Avatar, Due, PriorityMark, RouterLink, Stage, TaskCard],
  host: { class: 'block' },
  template: `
    @if (screen.narrow()) {
      <ul class="flex flex-col gap-2">
        @for (item of items(); track item.task.id) {
          <li>
            <a class="block rounded-lg" [routerLink]="item.link">
              <app-task-card [task]="item.task" />
            </a>
          </li>
        }
      </ul>
    } @else {
      <div class="panel">
        <ng-content />
        <ul class="divide-y divide-line">
          @for (item of items(); track item.task.id) {
            <li class="row-link flex h-12 items-center gap-3 px-4">
              <span class="flex w-4 shrink-0">
                @if (item.task.priority !== 'none') {
                  <app-priority-mark named [level]="item.task.priority" />
                }
              </span>
              <span class="w-19 shrink-0 truncate text-xs font-medium text-ink-3">
                {{ item.task.key }}
              </span>
              <a class="one-line flex-1" [routerLink]="item.link">
                <bdi>{{ item.task.title }}</bdi>
              </a>
              <span class="flex w-47.5 shrink-0 items-center gap-2">
                @if (item.stage; as stage) {
                  <app-stage [category]="stage" />
                }
                <bdi class="truncate text-xs text-ink-2">{{ item.place }}</bdi>
              </span>
              @if (item.stage) {
                <span class="flex w-14 shrink-0 items-center gap-1 text-xs text-ink-2">
                  @for (person of shown(item.task); track person.id) {
                    <app-avatar named [person]="person" />
                  }
                  @if (item.task.assignees.length > MOST_PEOPLE) {
                    +{{ item.task.assignees.length - 1 }}
                  }
                </span>
              }
              <span class="flex w-21 shrink-0 justify-end"><app-due [task]="item.task" /></span>
            </li>
          }
        </ul>
      </div>
    }
  `,
})
export class TaskList {
  protected readonly screen = inject(Screen);
  protected readonly MOST_PEOPLE = MOST_PEOPLE;

  readonly items = input.required<readonly TaskItem[]>();

  protected shown({ assignees }: Card) {
    return assignees.length > MOST_PEOPLE ? assignees.slice(0, 1) : assignees;
  }
}
