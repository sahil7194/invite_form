import { Injectable, computed, inject, signal } from '@angular/core';
import {
  type AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  type ValidationErrors,
  type ValidatorFn,
  Validators,
} from '@angular/forms';
import { debounceTime, merge, tap, type Observable } from 'rxjs';

import { InviteService } from './invite.service';
import type { InviteResult, UploadedFile } from './models';
import { type StepKey, type StepMeta, stepsFor } from './steps';

/** Patterns for Indian IDs and contact details. */
export const PATTERNS = {
  mobile: /^[6-9]\d{9}$/,
  pincode: /^\d{6}$/,
  aadhaar: /^\d{4}\s?\d{4}\s?\d{4}$/,
  pan: /^[A-Z]{5}\d{4}[A-Z]$/,
  passport: /^[A-Z]\d{7}$/,
  dl: /^[A-Z]{2}[-\s]?\d{2}[-\s]?\d{4}[-\s]?\d{7}$/,
};

export type IdType = 'aadhaar' | 'pan' | 'passport' | 'dl';

/** A required file control: valid once a file is attached. */
const fileRequired: ValidatorFn = c => (c.value ? null : { required: true });
const filesRequired: ValidatorFn = c => (Array.isArray(c.value) && c.value.length ? null : { required: true });

/** Last working day is needed unless the candidate still works there, and can't be before joining. */
const employmentDates: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const { current, joining_date, last_date } = g.getRawValue() as { current: boolean; joining_date: string; last_date: string };
  const last = g.get('last_date');
  if (!last) return null;
  let error: ValidationErrors | null = null;
  if (!current && !last_date) error = { required: true };
  else if (!current && joining_date && last_date < joining_date) error = { beforeJoining: true };
  if (JSON.stringify(last.errors) !== JSON.stringify(error)) last.setErrors(error);
  return null;
};

@Injectable({ providedIn: 'root' })
export class InviteStore {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(InviteService);

  readonly result = signal<InviteResult | null>(null);
  readonly invite = computed(() => this.result()?.invite ?? null);
  readonly token = computed(() => this.invite()?.token ?? null);
  readonly steps = computed<StepMeta[]>(() => stepsFor(this.invite()?.checks ?? []));
  /** Steps the candidate has finished (Save and continue passed). */
  readonly completed = signal<ReadonlySet<StepKey>>(new Set());
  readonly lastSaved = signal<Date | null>(null);
  readonly submitting = signal(false);
  /** Steps where Save and continue was pressed: their errors show even on untouched fields. */
  readonly attempted = signal<ReadonlySet<StepKey>>(new Set());
  /**
   * Bumped on every value, status or touched change in any step's form. Templates that
   * read form state read this too, so they redraw when a change comes from outside a
   * template event (a finished upload, a restored draft).
   */
  readonly version = signal(0);

  readonly fullName = computed(() => {
    const e = this.invite()?.employee;
    return e ? `${e.first_name} ${e.last_name}` : '';
  });
  readonly initials = computed(() => {
    const e = this.invite()?.employee;
    return e ? `${e.first_name[0] ?? ''}${e.last_name[0] ?? ''}`.toUpperCase() : '';
  });

  readonly forms = {
    personal: this.fb.group({
      first_name: ['', [Validators.required, Validators.maxLength(60)]],
      last_name: ['', [Validators.required, Validators.maxLength(60)]],
      father_name: ['', [Validators.required, Validators.maxLength(120)]],
      date_of_birth: ['', Validators.required],
      gender: ['', Validators.required],
      marital_status: [''],
      nationality: ['Indian', Validators.required],
      email: [{ value: '', disabled: true }],
      mobile: ['', [Validators.required, Validators.pattern(PATTERNS.mobile)]],
      photo: new FormControl<UploadedFile | null>(null, fileRequired),
    }),
    address: this.fb.group({
      current_address: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(300)]],
      state: ['', Validators.required],
      district: ['', Validators.required],
      pincode: ['', [Validators.required, Validators.pattern(PATTERNS.pincode)]],
      duration_of_stay: ['', Validators.required],
      landmark: [''],
      proof_file: new FormControl<UploadedFile | null>(null, fileRequired),
    }),
    identity: this.fb.group({
      document_type: ['aadhaar' as IdType, Validators.required],
      doc_number: ['', [Validators.required, Validators.pattern(PATTERNS.aadhaar)]],
      name: ['', Validators.required],
      dob: ['', Validators.required],
      father_name: ['', Validators.required],
      front_file: new FormControl<UploadedFile | null>(null, fileRequired),
      back_file: new FormControl<UploadedFile | null>(null, fileRequired),
    }),
    education: this.fb.group({
      entries: this.fb.array([this.educationEntry()]),
    }),
    employment: this.fb.group({
      has_experience: ['yes' as 'yes' | 'no', Validators.required],
      entries: this.fb.array([this.employmentEntry()]),
    }),
    reference: this.fb.group({
      entries: this.fb.array([this.referenceEntry(), this.referenceEntry()]),
    }),
    review: this.fb.group({
      consent: [false, Validators.requiredTrue],
    }),
  };

  constructor() {
    const id = this.forms.identity;
    id.controls.document_type.valueChanges.subscribe(t => this.applyIdRules(t));

    const emp = this.forms.employment;
    emp.controls.has_experience.valueChanges.subscribe(v => {
      if (v === 'no') emp.controls.entries.disable({ emitEvent: false });
      else emp.controls.entries.enable({ emitEvent: false });
    });

    merge(...Object.values(this.forms).map(f => f.events)).subscribe(() => this.version.update(n => n + 1));

    const all = Object.values(this.forms).map(f => f.valueChanges);
    merge(...all)
      .pipe(debounceTime(600))
      .subscribe(() => this.saveDraft());
  }

  // ----- entries -----

  educationEntry() {
    return this.fb.group({
      course_level: ['', Validators.required],
      course_name: ['', Validators.required],
      college_name: ['', Validators.required],
      institute: ['', Validators.required],
      enrollment_number: [''],
      passing_year: ['', [Validators.required, Validators.pattern(/^(19|20)\d{2}$/)]],
      course_status: ['completed', Validators.required],
      cgpa: [''],
      degree_file: new FormControl<UploadedFile | null>(null, fileRequired),
      marksheet_file: new FormControl<UploadedFile | null>(null),
    });
  }

  employmentEntry() {
    return this.fb.group(
      {
        company_name: ['', Validators.required],
        employee_code: [''],
        designation: ['', Validators.required],
        employment_type: ['full_time', Validators.required],
        joining_date: ['', Validators.required],
        last_date: [''],
        current: [false],
        hr_name: [''],
        hr_email: ['', Validators.email],
        hr_number: ['', Validators.pattern(PATTERNS.mobile)],
        appointment_letter_file: new FormControl<UploadedFile | null>(null, fileRequired),
        resignation_letter_file: new FormControl<UploadedFile | null>(null),
        payslips: new FormControl<UploadedFile[]>([], { nonNullable: true }),
      },
      { validators: employmentDates },
    );
  }

  referenceEntry() {
    return this.fb.group({
      reference_name: ['', Validators.required],
      association_with_reference: ['', Validators.required],
      reference_company_name: ['', Validators.required],
      reference_number: ['', [Validators.required, Validators.pattern(PATTERNS.mobile)]],
      reference_email: ['', [Validators.required, Validators.email]],
      known_since: [''],
    });
  }

  // ----- lifecycle -----

  /** Called by the invite guard once the token has loaded. */
  open(result: InviteResult): void {
    if (this.token() === result.invite.token) {
      this.result.set(result);
      return;
    }
    this.result.set(result);
    this.reset();
    const e = result.invite.employee;
    this.forms.personal.patchValue(
      {
        first_name: e.first_name,
        last_name: e.last_name,
        gender: e.gender,
        date_of_birth: e.date_of_birth,
        email: e.email,
        mobile: e.mobile,
      },
      { emitEvent: false },
    );
    this.forms.personal.controls.email.setValue(e.email, { emitEvent: false });
    this.restoreDraft(result.invite.token);
    localStorage.setItem(LAST_TOKEN_KEY, result.invite.token);
    this.version.update(n => n + 1);
  }

  form(key: StepKey): FormGroup {
    return this.forms[key] as unknown as FormGroup;
  }

  isComplete(key: StepKey): boolean {
    return this.completed().has(key);
  }

  markAttempted(key: StepKey): void {
    this.attempted.update(s => new Set(s).add(key));
  }

  /** Whether a field's error should show: touched, or its step was already attempted. */
  shows(key: StepKey, c: AbstractControl | null | undefined): boolean {
    this.version();
    return !!c && c.invalid && (c.touched || this.attempted().has(key));
  }

  markComplete(key: StepKey): void {
    this.completed.update(s => new Set(s).add(key));
    this.saveDraft();
  }

  /** The first step not yet finished: where "Continue where I left off" goes. */
  readonly resumeStep = computed<StepKey>(() => {
    const done = this.completed();
    return this.steps().find(s => !done.has(s.key))?.key ?? 'review';
  });

  submit(): Observable<{ reference: string; submitted_on: string }> {
    const token = this.token()!;
    const answers = Object.fromEntries(Object.entries(this.forms).map(([k, f]) => [k, f.getRawValue()]));
    this.submitting.set(true);
    return this.api.submit(token, answers).pipe(
      tap({
        next: r => {
          this.submitting.set(false);
          this.result.update(cur => (cur ? { ...cur, state: 'submitted', ...r } : cur));
          localStorage.removeItem(draftKey(token));
        },
        error: () => this.submitting.set(false),
      }),
    );
  }

  // ----- helpers -----

  private applyIdRules(type: IdType): void {
    const id = this.forms.identity.controls;
    id.doc_number.setValidators([Validators.required, Validators.pattern(PATTERNS[type])]);
    id.doc_number.updateValueAndValidity({ emitEvent: false });
    id.back_file.setValidators(type === 'pan' ? null : fileRequired);
    id.back_file.updateValueAndValidity({ emitEvent: false });
  }

  private reset(): void {
    Object.values(this.forms).forEach(f => f.reset(undefined, { emitEvent: false }));
    this.resize(this.forms.education.controls.entries, 1, () => this.educationEntry());
    this.resize(this.forms.employment.controls.entries, 1, () => this.employmentEntry());
    this.resize(this.forms.reference.controls.entries, 2, () => this.referenceEntry());
    this.completed.set(new Set());
    this.attempted.set(new Set());
    this.lastSaved.set(null);
  }

  private resize<T extends AbstractControl>(arr: FormArray<T>, n: number, make: () => T): void {
    while (arr.length > n) arr.removeAt(arr.length - 1, { emitEvent: false });
    while (arr.length < n) arr.push(make(), { emitEvent: false });
  }

  private saveDraft(): void {
    const token = this.token();
    if (!token || this.result()?.state !== 'ok') return;
    const draft: Draft = {
      values: Object.fromEntries(Object.entries(this.forms).map(([k, f]) => [k, f.getRawValue()])),
      completed: [...this.completed()],
      saved_at: new Date().toISOString(),
    };
    localStorage.setItem(draftKey(token), JSON.stringify(draft));
    this.lastSaved.set(new Date(draft.saved_at));
  }

  private restoreDraft(token: string): void {
    const raw = localStorage.getItem(draftKey(token));
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as Draft;
      const v = draft.values as Record<StepKey, Record<string, unknown> & { entries?: unknown[] }>;
      this.resize(this.forms.education.controls.entries, v.education?.entries?.length || 1, () => this.educationEntry());
      this.resize(this.forms.employment.controls.entries, v.employment?.entries?.length || 1, () => this.employmentEntry());
      this.resize(this.forms.reference.controls.entries, v.reference?.entries?.length || 2, () => this.referenceEntry());
      for (const [k, f] of Object.entries(this.forms)) {
        const val = v[k as StepKey];
        if (val) (f as FormGroup).patchValue(val, { emitEvent: false });
      }
      this.applyIdRules(this.forms.identity.controls.document_type.value);
      if (this.forms.employment.controls.has_experience.value === 'no') {
        this.forms.employment.controls.entries.disable({ emitEvent: false });
      }
      this.completed.set(new Set(draft.completed));
      this.lastSaved.set(new Date(draft.saved_at));
    } catch {
      localStorage.removeItem(draftKey(token));
    }
  }
}

interface Draft {
  values: Record<string, unknown>;
  completed: StepKey[];
  saved_at: string;
}

export const LAST_TOKEN_KEY = 'bgv-invite:last-token';

function draftKey(token: string): string {
  return `bgv-invite:${token}:draft`;
}
