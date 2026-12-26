import { effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Language } from '@core/language/language.service';

export function pageTitle(parts: () => readonly string[]) {
  const title = inject(Title);
  const { text } = inject(Language);
  effect(() => title.setTitle([...parts(), text().app].filter((part) => part).join(' - ')));
}
