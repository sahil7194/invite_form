import { inject } from '@angular/core';
import type { AbstractControl } from '@angular/forms';

import { InviteStore } from '@/core/invite-store';
import type { StepKey } from '@/core/steps';

/** Shared by every step: the store, and when a field's error shows. */
export abstract class StepBase {
  protected readonly store = inject(InviteStore);
  protected abstract readonly key: StepKey;

  /** The field's error is showing. */
  protected bad(c: AbstractControl | null | undefined): boolean {
    return this.store.shows(this.key, c);
  }

  /** aria-invalid value: true or nothing. */
  protected inv(c: AbstractControl | null | undefined): true | null {
    return this.bad(c) || null;
  }

  protected has(c: AbstractControl | null | undefined, error: string): boolean {
    return !!c?.hasError(error);
  }
}

/** Indian states, for the address and ID steps. MOCK until a states endpoint is wired. */
export const STATES: Record<string, string[]> = {
  Delhi: ['New Delhi', 'North Delhi', 'South Delhi', 'East Delhi', 'West Delhi'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  Karnataka: ['Bengaluru Urban', 'Mysuru', 'Mangaluru', 'Hubballi-Dharwad'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'],
  Telangana: ['Hyderabad', 'Rangareddy', 'Warangal'],
  'Uttar Pradesh': ['Lucknow', 'Noida (Gautam Buddh Nagar)', 'Kanpur', 'Varanasi'],
  'West Bengal': ['Kolkata', 'Howrah', 'Darjeeling'],
};

/** Native select, styled like z-input, with a chevron. */
export const SELECT_CLASS =
  'h-11 w-full appearance-none rounded-lg border border-input bg-white select-chevron ps-3 pe-10 text-[15px] text-navy outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 disabled:bg-muted disabled:text-muted-foreground';
