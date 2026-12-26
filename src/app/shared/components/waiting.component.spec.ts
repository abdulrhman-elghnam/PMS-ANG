import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Problem } from '@core/http/problem.util';
import { type Loadable, Waiting } from './waiting.component';

describe('Waiting', () => {
  const loadable = (problem?: Problem) => ({ error: signal(problem), reload: vi.fn() });

  async function show(...loadables: Loadable[]) {
    const fixture = TestBed.createComponent(Waiting);
    fixture.componentRef.setInput('for', loadables);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('says what went wrong and loads again only what failed', async () => {
    const fine = loadable();
    const failed = loadable(new Problem('No answer', 503));
    const page = await show(fine, failed);

    expect(page.querySelector('[role=alert]')?.textContent).toContain('No answer');
    page.querySelector('button')?.click();
    expect(failed.reload).toHaveBeenCalled();
    expect(fine.reload).not.toHaveBeenCalled();
  });

  it('does not offer to try again when there is nothing to load', async () => {
    const page = await show(loadable(new Problem('Not found', 404)));

    expect(page.querySelector('[role=alert]')?.textContent).toContain('Not found');
    expect(page.querySelector('button')).toBeNull();
  });
});
