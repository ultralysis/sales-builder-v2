import { HttpBackend, HttpResponse, provideHttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { TabappV2Client } from '../core/api/tabapp-v2-client';
import { buttonNamed, openApp, resetLocation, textOf } from '../../testing/open-app';

/** Answers every request with the same text, as comphp does when it dies before reaching tabappv2. */
function answeringWith(body: string) {
  class TextBackend implements HttpBackend {
    handle(): Observable<HttpResponse<string>> {
      return of(new HttpResponse({ status: 200, body }));
    }
  }
  return [
    provideHttpClient(),
    { provide: HttpBackend, useClass: TextBackend },
    { provide: TabappV2Client, useClass: TabappV2Client },
  ];
}

describe('App shell with server answers that are not data', () => {
  afterEach(resetLocation);

  it('offers "Try again" when the server answers "Class not found", without asking to sign in again', async () => {
    const { root } = await openApp('/store', { providers: answeringWith('Class not found') });

    expect(textOf(root.querySelector('h1'))).toBe('Sales Builder could not load this project');
    expect(textOf(root)).not.toContain('Your session has ended');
    expect(buttonNamed(root, 'Try again')).not.toBeNull();
  });

  it('asks to sign in again when the server answers with a sign-in page', async () => {
    const { root } = await openApp('/store', {
      providers: answeringWith('<!DOCTYPE html><html><body><form>Sign in</form></body></html>'),
    });

    expect(textOf(root.querySelector('h1'))).toBe('Your session has ended');
  });
});
