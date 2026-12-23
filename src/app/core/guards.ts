import { inject } from '@angular/core';
import { type ActivatedRouteSnapshot, type CanActivateChildFn, type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';

import { InviteService } from './invite.service';
import { InviteStore, LAST_TOKEN_KEY } from './invite-store';
import type { ApiError } from './models';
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

  if (store.token() === token && store.config()) return true;

  const api = inject(InviteService);
  return forkJoin([api.load(token), api.steps(token)]).pipe(
    map(([config, saved]) => {
      store.open(token, config, saved);
      if (config.invite.status === 'expired') return router.parseUrl('/link-expired');
      return true;
    }),
    catchError((e: ApiError) => {
      // Only a link the server rejects is "not valid"; a dropped connection or a server error can be retried.
      if (e.status === 404 || e.status === 400) {
        if (localStorage.getItem(LAST_TOKEN_KEY) === token) localStorage.removeItem(LAST_TOKEN_KEY);
        return of(router.parseUrl('/link-invalid'));
      }
      return of(router.createUrlTree(['/link-invalid'], { queryParams: { reason: e.status === 429 ? 'busy' : 'error', retry: token } }));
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
  const status = store.status();
  if (!token || !status) return router.parseUrl('/link-invalid');

  const base = `/v/${encodeURIComponent(token)}`;
  const leaf = deepest(child);
  const isDone = leaf.data['page'] === 'done';
  const step = leaf.data['step'] as StepKey | undefined;

  if (status === 'submitted') return isDone ? true : router.parseUrl(`${base}/done`);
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
