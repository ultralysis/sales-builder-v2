import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { withHashLocation } from '@angular/router';
import { provideAppRouter } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    // Hash routing keeps every step on index.php, so the server needs no rewrite rules,
    // and projectID stays in the real query string across steps.
    provideAppRouter(withHashLocation()),
  ],
};
