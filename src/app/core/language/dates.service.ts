import { Service, computed, inject, signal } from '@angular/core';
import { Language } from './language.service';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export type Urgency = 'normal' | 'soon' | 'late' | 'done';

@Service()
export class Dates {
  private readonly language = inject(Language);
  private readonly now = signal(new Date());
  readonly today = computed(() => dayOf(this.now()));

  private readonly names = computed(() => {
    const locale = this.language.code() === 'ar' ? 'ar-EG' : 'en-US';
    return {
      month: new Intl.DateTimeFormat(locale, { month: 'short' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
      longWeekday: new Intl.DateTimeFormat(locale, { weekday: 'long' }),
    };
  });

  constructor() {
    setInterval(() => this.now.set(new Date()), MINUTE / 2);
  }

  full(value: string): string {
    const date = parse(value);
    return `${date.getDate()} ${this.names().month.format(date)} ${date.getFullYear()}`;
  }

  short(value: string): string {
    const date = parse(value);
    const far = Math.abs(date.getTime() - this.now().getTime()) > 183 * DAY;
    return far ? this.full(value) : `${date.getDate()} ${this.names().month.format(date)}`;
  }

  day(value: string): string {
    const text = this.language.text();
    const away = this.daysUntil(value);
    if (away === 0) return text.today;
    if (away === 1) return text.tomorrow;
    return this.short(value);
  }

  weekday(day: string): string {
    return this.names().weekday.format(parse(day));
  }

  heading(time: string): string {
    const text = this.language.text();
    const day = dayOf(new Date(time));
    const away = this.daysUntil(day);
    if (away === 0) return text.today;
    if (away === -1) return text.yesterday;
    return `${this.names().longWeekday.format(parse(day))} ${this.short(day)}`;
  }

  ago(time: string): string {
    const text = this.language.text();
    const minutes = Math.floor((this.now().getTime() - Date.parse(time)) / MINUTE);
    if (minutes < 1) return text.justNow;
    if (minutes < 60) return text.minutesAgo(minutes);
    if (minutes < 6 * 60) return text.hoursAgo(Math.floor(minutes / 60));
    return clock(new Date(time));
  }

  moment(time: string): string {
    const day = dayOf(new Date(time));
    if (day === this.today()) return this.ago(time);
    return this.language.text().at(this.short(day), clock(new Date(time)));
  }

  daysUntil(day: string): number {
    return Math.round((parse(day).getTime() - parse(this.today()).getTime()) / DAY);
  }

  after(days: number): string {
    const date = parse(this.today());
    date.setDate(date.getDate() + days);
    return dayOf(date);
  }

  urgency(task: { dueDate: string | null; completedAt: string | null }): Urgency {
    if (task.completedAt) return 'done';
    const away = task.dueDate ? this.daysUntil(task.dueDate) : Infinity;
    if (away < 0) return 'late';
    return away < 2 ? 'soon' : 'normal';
  }
}

function parse(value: string): Date {
  return value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
}

function dayOf(date: Date): string {
  const two = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function clock(time: Date): string {
  const two = (part: number) => String(part).padStart(2, '0');
  return `${two(time.getHours())}:${two(time.getMinutes())}`;
}
