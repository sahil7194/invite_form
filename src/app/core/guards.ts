import { inject } from '@angular/core';
import { type ActivatedRouteSnapshot, type CanActivateChildFn, type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { InviteService } from './invite.service';
import { InviteStore, LAST_TOKEN_KEY } from './invite-store';
import type { StepKey } from './steps';

/** `''` → the welcome page of the saved link, or "link not valid" when there is none. */
export function homeRedirect(): string {
  const token = localStorage.getItem(LAST_TOKEN_KEY);
  return token ? `/v/${encodeURIComponent(token)}` : '/link-invalid';
}

/** Loads the invite for `:token`. A token that doesn't open goes to its error page. */
export const inviteGuard: CanActivateFn = route => {
  const router = inject(Router);
  const store = inject(InviteStore);
  const token = route.paramMap.get('token') ?? '';

  if (store.token() === token && store.result()) return true;

  return inject(InviteService)
    .load(token)
    .pipe(
      map(result => {
        store.open(result);
        if (result.state === 'expired') return router.parseUrl('/link-expired');
        return true;
      }),
      catchError(() => {
        if (localStorage.getItem(LAST_TOKEN_KEY) === token) localStorage.removeItem(LAST_TOKEN_KEY);
        return of(router.parseUrl('/link-invalid'));
      }),
    );
};

/**
 * Keeps the candidate on pages that fit the invite's state:
 * a submitted invite shows only "done"; an open one can't reach "done",
 * a step the lot didn't ask for, or a step past the first one left unfinished.
 */
export const inviteStateGuard: CanActivateChildFn = (child: ActivatedRouteSnapshot): boolean | UrlTree => {
  const router = inject(Router);
  const store = inject(InviteStore);
  const token = store.token();
  const result = store.result();
  if (!token || !result) return router.parseUrl('/link-invalid');

  const base = `/v/${encodeURIComponent(token)}`;
  const leaf = deepest(child);
  const isDone = leaf.data['page'] === 'done';
  const step = leaf.data['step'] as StepKey | undefined;

  if (result.state === 'submitted') return isDone ? true : router.parseUrl(`${base}/done`);
  if (isDone) return router.parseUrl(base);
  if (!step) return true;

  const steps = store.steps();
  const index = steps.findIndex(s => s.key === step);
  if (index < 0) return router.parseUrl(base);
  const resumeIndex = steps.findIndex(s => s.key === store.resumeStep());
  if (index > resumeIndex) return router.parseUrl(`${base}/${store.resumeStep()}`);
  return true;
};

function deepest(r: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  while (r.firstChild) r = r.firstChild;
  return r;
}
