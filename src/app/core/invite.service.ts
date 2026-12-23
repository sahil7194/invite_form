import { HttpClient, HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Observable, catchError, filter, map, shareReplay, throwError } from 'rxjs';

import { env } from '../../environments/env';
import type {
  ApiError,
  ApiResponse,
  FormConfig,
  FormStepKey,
  IdName,
  StepOut,
  SubmitResult,
  UploadEvent,
  UploadedFile,
} from './models';

/** Bumped when the consent wording on the review step changes. */
export const CONSENT_TEXT_VERSION = '2026-12-v1';

/**
 * Candidate form API: /api/public/invites/{token}/…
 * The token from the invite link is the only credential; no auth header.
 */
@Injectable({ providedIn: 'root' })
export class InviteService {
  private readonly http = inject(HttpClient);
  private readonly lookups = new Map<string, Observable<IdName[]>>();

  private url(token: string, path = ''): string {
    return `${env.apiUrl}/public/invites/${encodeURIComponent(token)}${path}`;
  }

  load(token: string): Observable<FormConfig> {
    return this.http.get<ApiResponse<FormConfig>>(this.url(token)).pipe(unwrap());
  }

  steps(token: string): Observable<StepOut[]> {
    return this.http.get<ApiResponse<StepOut[]>>(this.url(token, '/steps')).pipe(unwrap());
  }

  saveStep(token: string, step: FormStepKey, complete: boolean, data: Record<string, unknown>): Observable<StepOut> {
    return this.http.put<ApiResponse<StepOut>>(this.url(token, `/steps/${step}`), { complete, data }).pipe(unwrap());
  }

  states(token: string): Observable<IdName[]> {
    return this.cached(`states`, () => this.http.get<ApiResponse<IdName[]>>(this.url(token, '/lookups/states')));
  }

  districts(token: string, stateId: number): Observable<IdName[]> {
    return this.cached(`districts:${stateId}`, () =>
      this.http.get<ApiResponse<IdName[]>>(this.url(token, '/lookups/districts'), { params: { state_id: stateId } }),
    );
  }

  /** Multipart upload with real progress. */
  upload(token: string, file: File): Observable<UploadEvent> {
    const body = new FormData();
    body.append('file', file);
    return this.http
      .post<ApiResponse<UploadedFile>>(this.url(token, '/uploads'), body, { reportProgress: true, observe: 'events' })
      .pipe(
        map((e): UploadEvent | null => {
          if (e.type === HttpEventType.UploadProgress) {
            return { kind: 'progress', percent: e.total ? Math.round((e.loaded / e.total) * 100) : 50 };
          }
          if (e.type === HttpEventType.Response && e.body?.data) return { kind: 'done', file: e.body.data };
          return null;
        }),
        filter((e): e is UploadEvent => e !== null),
        catchError(toApiError),
      );
  }

  submit(token: string): Observable<SubmitResult> {
    return this.http
      .post<ApiResponse<SubmitResult>>(this.url(token, '/submit'), { consent: true, consent_text_version: CONSENT_TEXT_VERSION })
      .pipe(unwrap());
  }

  /** Lookups are the same for every invite; fetch each once. A failed fetch is retried next time. */
  private cached(key: string, fetch: () => Observable<ApiResponse<IdName[]>>): Observable<IdName[]> {
    let hit = this.lookups.get(key);
    if (!hit) {
      hit = fetch().pipe(
        unwrap(),
        catchError(err => {
          this.lookups.delete(key);
          return throwError(() => err);
        }),
        shareReplay(1),
      );
      this.lookups.set(key, hit);
    }
    return hit;
  }
}

function unwrap<T>() {
  return (source: Observable<ApiResponse<T>>): Observable<T> =>
    source.pipe(
      map(r => r.data as T),
      catchError(toApiError),
    );
}

function toApiError(err: unknown): Observable<never> {
  const e = err as HttpErrorResponse;
  const body = (e?.error ?? {}) as Partial<ApiResponse<unknown>>;
  const apiError: ApiError = {
    status: e?.status ?? 0,
    message: body.message || (e?.status ? 'Something went wrong. Try again.' : 'We couldn’t reach the server. Check your connection.'),
    errors: body.errors ?? {},
  };
  return throwError(() => apiError);
}
