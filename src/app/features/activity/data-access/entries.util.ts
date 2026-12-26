import { type Pages, loadPages } from '@core/http/load.util';
import type { Entry } from '../models/entry.model';

export function loadEntries(owner: () => string | undefined): Pages<Entry> {
  return loadPages<Entry>(() => {
    const path = owner();
    return path ? { path: `${path}/activity` } : undefined;
  });
}
