import { Directionality } from '@angular/cdk/bidi';
import { DOCUMENT, Service, computed, effect, inject, signal } from '@angular/core';
import { recall, remember } from '../config/memory.util';
import { arabic } from './arabic';
import { type Text, english } from './english';

export type Code = 'en' | 'ar';

@Service()
export class Language {
  private readonly page = inject(DOCUMENT).documentElement;
  private readonly directionality = inject(Directionality);

  readonly code = signal(preferred());
  readonly text = computed<Text>(() => (this.code() === 'ar' ? arabic : english));

  constructor() {
    effect(() => {
      const direction = this.code() === 'ar' ? 'rtl' : 'ltr';
      this.page.lang = this.code();
      this.page.dir = direction;
      this.directionality.valueSignal.set(direction);
      this.directionality.change.emit(direction);
    });
  }

  change(code: Code) {
    remember('language', code);
    this.code.set(code);
  }

  switch() {
    this.change(this.code() === 'ar' ? 'en' : 'ar');
  }

  role(name: string): string {
    return this.text().roleNames[name] ?? name;
  }
}

function preferred(): Code {
  const code = recall('language') ?? navigator.language;
  return code.startsWith('ar') ? 'ar' : 'en';
}
