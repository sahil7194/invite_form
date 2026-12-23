import type { Routes } from '@angular/router';

import { homeRedirect, inviteGuard, inviteStateGuard } from './core/guards';
import type { StepKey } from './core/steps';

const step = (key: StepKey, title: string, load: Routes[number]['loadComponent']) => ({
  path: key,
  title: `${title} · Background verification`,
  data: { step: key },
  loadComponent: load,
});

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: () => homeRedirect() },
  {
    path: 'link-invalid',
    title: 'Link not valid · Background verification',
    loadComponent: () => import('./features/invalid-link/invalid-link').then(m => m.InvalidLink),
  },
  {
    path: 'link-expired',
    title: 'Link expired · Background verification',
    loadComponent: () => import('./features/expired/expired').then(m => m.Expired),
  },
  {
    path: 'v/:token',
    canActivate: [inviteGuard],
    canActivateChild: [inviteStateGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Welcome · Background verification',
        loadComponent: () => import('./features/welcome/welcome').then(m => m.Welcome),
      },
      {
        path: 'done',
        title: 'Submitted · Background verification',
        data: { page: 'done' },
        loadComponent: () => import('./features/submitted/submitted').then(m => m.Submitted),
      },
      {
        path: '',
        loadComponent: () => import('./features/shell/step-shell').then(m => m.StepShell),
        children: [
          step('personal', 'Personal details', () => import('./features/steps/personal/personal-step').then(m => m.PersonalStep)),
          step('address', 'Address', () => import('./features/steps/address/address-step').then(m => m.AddressStep)),
          step('identity', 'Identity', () => import('./features/steps/identity/identity-step').then(m => m.IdentityStep)),
          step('education', 'Education', () => import('./features/steps/education/education-step').then(m => m.EducationStep)),
          step('employment', 'Employment', () => import('./features/steps/employment/employment-step').then(m => m.EmploymentStep)),
          step('reference', 'References', () => import('./features/steps/reference/reference-step').then(m => m.ReferenceStep)),
          step('review', 'Review and submit', () => import('./features/steps/review/review-step').then(m => m.ReviewStep)),
        ],
      },
    ],
  },
  {
    path: '**',
    title: 'Page not found · Background verification',
    loadComponent: () => import('./features/not-found/not-found').then(m => m.NotFound),
  },
];
