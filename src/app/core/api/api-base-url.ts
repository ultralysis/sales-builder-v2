import { InjectionToken } from '@angular/core';

/** The comphp entry point. Same origin in production; proxied to staging by `pnpm start`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  factory: () => '/comphp/index.php',
});
