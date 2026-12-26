import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '@core/config/api-url.token';
import { english } from '@core/language/english';
import SignInPage from './sign-in.page';

async function open(address: { google?: string; next?: string }) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      { provide: API_URL, useValue: 'https://tasks.example/api/v1' },
    ],
  });
  const fixture = TestBed.createComponent(SignInPage);
  for (const [name, value] of Object.entries(address)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('SignInPage', () => {
  it('leads to Google and remembers the page to open afterwards', async () => {
    const page = await open({ next: '/w/marsa/people?tab=2' });
    const link = page.querySelector<HTMLAnchorElement>('app-google a');
    expect(link?.href).toBe(
      'https://tasks.example/api/v1/auth/google?next=%2Fw%2Fmarsa%2Fpeople%3Ftab%3D2',
    );
    expect(page.querySelector('[role=alert]')).toBeNull();
  });

  it('says why signing in with Google did not work', async () => {
    const failed = await open({ google: 'failed' });
    expect(failed.querySelector('[role=alert]')?.textContent).toContain(english.google.failed);

    TestBed.resetTestingModule();
    const doubtful = await open({ google: 'email' });
    expect(doubtful.querySelector('[role=alert]')?.textContent).toContain(english.google.email);
  });
});
