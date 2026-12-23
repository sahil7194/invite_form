import { Injectable } from '@angular/core';
import { type Observable, delay, of, throwError } from 'rxjs';

import type { Invite, InviteResult, UploadedFile } from './models';

/**
 * Candidate-facing API.
 *
 * MOCK: the backend has no endpoint yet that opens an invite from its token or takes
 * the candidate's answers. This service stands in with the same shapes, so it can be
 * pointed at the real API (GET /api/invites/{token}, POST /api/invites/{token}/submit,
 * POST /api/uploads) without touching the screens.
 *
 * Demo tokens: `demo` (open), `expired`, `submitted`. Anything else is not valid.
 */
@Injectable({ providedIn: 'root' })
export class InviteService {
  private readonly latency = 450;

  load(token: string): Observable<InviteResult> {
    const submitted = localStorage.getItem(submittedKey(token));
    if (token === 'demo' && submitted) {
      const s = JSON.parse(submitted) as { reference: string; submitted_on: string };
      return of<InviteResult>({ state: 'submitted', invite: demoInvite(token), ...s }).pipe(delay(this.latency));
    }
    switch (token) {
      case 'demo':
        return of<InviteResult>({ state: 'ok', invite: demoInvite(token) }).pipe(delay(this.latency));
      case 'expired':
        return of<InviteResult>({
          state: 'expired',
          invite: { ...demoInvite(token), sent_on: '2026-12-09', expires_on: '2026-12-23' },
        }).pipe(delay(this.latency));
      case 'submitted':
        return of<InviteResult>({
          state: 'submitted',
          invite: demoInvite(token),
          reference: 'BGV-2026-00418',
          submitted_on: new Date().toISOString(),
        }).pipe(delay(this.latency));
      default:
        return throwError(() => ({ status: 404 })).pipe(delay(this.latency));
    }
  }

  submit(token: string, _answers: unknown): Observable<{ reference: string; submitted_on: string }> {
    const result = {
      reference: `BGV-2026-${String(Math.floor(Math.random() * 90000) + 10000)}`,
      submitted_on: new Date().toISOString(),
    };
    localStorage.setItem(submittedKey(token), JSON.stringify(result));
    return of(result).pipe(delay(900));
  }

  /** Stands in for POST /api/uploads: only the file's details are kept. */
  upload(file: File): Observable<UploadedFile> {
    const safe = file.name.replace(/[^\w.-]+/g, '-');
    return of<UploadedFile>({
      path: `uploads/${Math.random().toString(16).slice(2, 14)}-${safe}`,
      name: file.name,
      size: file.size,
      content_type: file.type,
    }).pipe(delay(1200));
  }
}

function submittedKey(token: string): string {
  return `bgv-invite:${token}:submitted`;
}

function demoInvite(token: string): Invite {
  return {
    token,
    employee: {
      first_name: 'Priya',
      last_name: 'Sharma',
      gender: 'female',
      date_of_birth: '1996-08-14',
      email: 'priya.sharma@gmail.com',
      mobile: '9876543210',
      designation: 'Software Engineer',
    },
    company: { name: 'Acme Technologies', initials: 'AT' },
    lot: { name: 'Lot B-12' },
    checks: ['identity', 'address', 'education', 'employment', 'reference'],
    sent_on: '2026-12-16',
    expires_on: '2026-12-30',
    hr_email: 'hr@acme.example',
  };
}
