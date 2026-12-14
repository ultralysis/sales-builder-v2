import { EnvironmentProviders } from '@angular/core';
import { provideRouter, RouterFeatures, Routes, withComponentInputBinding } from '@angular/router';
import { stepGuard } from './flow/story-flow';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./shell/app-shell').then((m) => m.AppShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'store' },
      {
        path: 'store',
        title: 'Choose store - Sales Builder',
        loadComponent: () =>
          import('./features/store-selection/store-step-page').then((m) => m.StoreStepPage),
        data: { step: 'store' },
      },
      {
        path: 'uplift',
        title: 'Find uplift - Sales Builder',
        loadComponent: () =>
          import('./features/step-placeholder/step-placeholder').then((m) => m.StepPlaceholder),
        canActivate: [stepGuard('uplift')],
        data: { step: 'uplift' },
      },
      {
        path: 'story',
        title: 'Build story - Sales Builder',
        loadComponent: () =>
          import('./features/step-placeholder/step-placeholder').then((m) => m.StepPlaceholder),
        canActivate: [stepGuard('story')],
        data: { step: 'story' },
      },
      { path: '**', redirectTo: 'store' },
    ],
  },
];

/** The app's router, shared by the app and its tests; the app adds hash routing. */
export function provideAppRouter(...features: RouterFeatures[]): EnvironmentProviders {
  return provideRouter(routes, withComponentInputBinding(), ...features);
}
