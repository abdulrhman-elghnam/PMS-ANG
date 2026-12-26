import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Session } from '@core/auth/session.service';
import { App } from './app.component';

describe('App', () => {
  it('offers to try again when the server does not answer', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const fixture = TestBed.createComponent(App);
    const retry = vi.fn();
    TestBed.inject(Session).unreachable.set({ text: 'No answer', retry });
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('[role=alert]')?.textContent).toContain('No answer');
    page.querySelector('button')?.click();
    expect(retry).toHaveBeenCalled();
  });
});
