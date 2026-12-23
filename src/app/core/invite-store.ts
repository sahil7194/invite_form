import { Injectable, computed, inject, signal } from '@angular/core';
import {
  type AbstractControl,
  FormArray,
  FormControl,
  type FormGroup,
  NonNullableFormBuilder,
  type ValidationErrors,
  type ValidatorFn,
  Validators,
} from '@angular/forms';
import { debounceTime, firstValueFrom, merge, type Observable, tap } from 'rxjs';

import { fromApiDate, fromApiMonth, toApiDate, toApiMonth } from './api-dates';
import { InviteService } from './invite.service';
import type { ApiError, FormConfig, StepOut, SubmitResult, UploadedFile } from './models';
import { type FormStep, type StepKey, flagOption, listOption, stepsFor } from './steps';

/** Patterns for Indian IDs and contact details (the backend checks the same). */
export const PATTERNS = {
  mobile: /^[6-9]\d{9}$/,
  phone: /^\d{10}$/,
  pincode: /^\d{6}$/,
  aadhaar: /^\d{4}\s?\d{4}\s?\d{4}$/,
  pan: /^[A-Z]{5}\d{4}[A-Z]$/,
  passport: /^[A-Z]\d{7}$/,
  dl: /^[A-Z]{2}\s?\d{2}\s?\d{4}\s?\d{7}$/,
};

export type IdType = 'aadhaar' | 'pan' | 'passport' | 'dl';
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** The last link opened on this device: where "home" goes. */
export const LAST_TOKEN_KEY = 'bgv-invite:last-token';

/** A required file control: valid once a file is attached. */
const fileRequired: ValidatorFn = c => (c.value ? null : { required: true });

/** Sets a child's errors from a group rule, without fighting its own validators. */
function setChildErrors(c: AbstractControl | null, error: ValidationErrors | null): void {
  if (c && JSON.stringify(c.errors) !== JSON.stringify(error)) c.setErrors(error);
}

/** Last working day is needed unless the candidate still works there, and can't be before joining. */
const employmentDates: ValidatorFn = g => {
  const { is_current, joining_date, last_date } = g.getRawValue() as { is_current: boolean; joining_date: string; last_date: string };
  let error: ValidationErrors | null = null;
  if (!is_current && !last_date) error = { required: true };
  else if (!is_current && joining_date && last_date < joining_date) error = { beforeJoining: true };
  setChildErrors(g.get('last_date'), error);
  return null;
};

/** ID number format and back photo depend on the chosen ID type. */
function identityRules(backRequiredFor: readonly string[]): ValidatorFn {
  return g => {
    const { document_type, doc_number, back_file } = g.getRawValue() as { document_type: IdType | ''; doc_number: string; back_file: unknown };
    let num: ValidationErrors | null = null;
    if (!doc_number.trim()) num = { required: true };
    else if (document_type && PATTERNS[document_type] && !PATTERNS[document_type].test(doc_number.trim().toUpperCase())) num = { pattern: true };
    setChildErrors(g.get('doc_number'), num);
    const needBack = !!document_type && backRequiredFor.includes(document_type);
    setChildErrors(g.get('back_file'), needBack && !back_file ? { required: true } : null);
    return null;
  };
}

/** A past address needs the month the candidate moved out, not before they moved in. */
function addressDates(isPast: boolean): ValidatorFn {
  return g => {
    const { residing_from, residing_to } = g.getRawValue() as { residing_from: string; residing_to: string };
    let error: ValidationErrors | null = null;
    if (isPast && !residing_to) error = { required: true };
    else if (residing_from && residing_to && residing_to < residing_from) error = { beforeFrom: true };
    setChildErrors(g.get('residing_to'), error);
    return null;
  };
}

type Data = Record<string, unknown>;
const pathOf = (f: unknown) => (f && typeof f === 'object' && 'path' in f ? (f as UploadedFile).path : null);
const blank = (v: unknown) => (v === '' || v === undefined ? null : v);
const fileOf = (v: unknown): UploadedFile | null => (v && typeof v === 'object' && 'path' in v ? (v as UploadedFile) : null);
const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));

@Injectable({ providedIn: 'root' })
export class InviteStore {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(InviteService);

  readonly token = signal<string | null>(null);
  readonly config = signal<FormConfig | null>(null);
  readonly status = computed(() => this.config()?.invite.status ?? null);
  readonly steps = computed<FormStep[]>(() => stepsFor(this.config()?.steps ?? []));

  /** What the pages show about the invite, in the shape the templates read. */
  readonly invite = computed(() => {
    const c = this.config();
    if (!c) return null;
    const name = c.company.name;
    return {
      company: { name, initials: initialsOf(name) },
      employee: {
        first_name: c.candidate.first_name,
        last_name: c.candidate.last_name ?? '',
        email: c.candidate.email,
        designation: c.candidate.designation ?? '',
      },
      lot: c.lot,
      hr_email: c.hr_contact?.email ?? '',
      /** ISO dates, for the date pipe. */
      sent_on: fromApiDate(c.invite.sent_on),
      expires_on: fromApiDate(c.invite.expires_on),
    };
  });
  /** Submission outcome, for the done and expired pages. */
  readonly result = computed(() => {
    const c = this.config();
    if (!c) return null;
    return { state: c.invite.status, reference: c.invite.reference, submitted_on: c.invite.submitted_at };
  });

  /** Steps the backend has as complete. */
  readonly completed = signal<ReadonlySet<StepKey>>(new Set());
  readonly lastSaved = signal<Date | null>(null);
  readonly saveState = signal<SaveState>('idle');
  readonly submitting = signal(false);
  /** Steps where Save and continue was pressed: their errors show even on untouched fields. */
  readonly attempted = signal<ReadonlySet<StepKey>>(new Set());
  /** Step-level messages from the backend, e.g. "Add your Aadhaar card." */
  readonly stepErrors = signal<Partial<Record<StepKey, string>>>({});
  /**
   * Bumped on every value, status or touched change in any step's form. Templates that read
   * form state read this too, so they redraw when a change comes from outside a template
   * event (a finished upload, a restored step, server errors).
   */
  readonly version = signal(0);
  /** Names of states (`s:<id>`) and districts (`d:<id>`) seen so far, for the review page. */
  readonly placeNames = signal<Record<string, string>>({});

  readonly fullName = computed(() => {
    const c = this.config()?.candidate;
    return c ? [c.first_name, c.last_name].filter(Boolean).join(' ') : '';
  });
  readonly initials = computed(() => {
    const c = this.config()?.candidate;
    return c ? `${c.first_name[0] ?? ''}${c.last_name?.[0] ?? ''}`.toUpperCase() : '';
  });

  readonly forms = {
    personal: this.fb.group({
      first_name: ['', [Validators.required, Validators.maxLength(60)]],
      last_name: ['', [Validators.required, Validators.maxLength(60)]],
      father_name: ['', [Validators.required, Validators.maxLength(120)]],
      date_of_birth: ['', Validators.required],
      gender: ['', Validators.required],
      marital_status: [''],
      nationality: ['Indian', [Validators.required, Validators.maxLength(60)]],
      email: [{ value: '', disabled: true }],
      mobile: ['', [Validators.required, Validators.pattern(PATTERNS.mobile)]],
      photo_file: new FormControl<UploadedFile | null>(null, fileRequired),
    }),
    identity: this.fb.group({ entries: this.fb.array([this.identityEntry()]) }),
    address: this.fb.group({ entries: this.fb.array([this.addressEntry(false)]) }),
    education: this.fb.group({ entries: this.fb.array([this.educationEntry()]) }),
    employment: this.fb.group({
      has_experience: ['yes' as 'yes' | 'no', Validators.required],
      entries: this.fb.array([this.employmentEntry()]),
    }),
    reference: this.fb.group({ entries: this.fb.array([this.referenceEntry()]) }),
    review: this.fb.group({ consent: [false, Validators.requiredTrue] }),
  };

  private chain: Promise<unknown> = Promise.resolve();

  constructor() {
    const emp = this.forms.employment;
    emp.controls.has_experience.valueChanges.subscribe(v => {
      if (v === 'no') emp.controls.entries.disable({ emitEvent: false });
      else emp.controls.entries.enable({ emitEvent: false });
    });

    merge(...Object.values(this.forms).map(f => f.events)).subscribe(() => this.version.update(n => n + 1));

    // Autosave: a draft of each step a moment after the candidate stops typing.
    for (const key of ['personal', 'identity', 'address', 'education', 'employment', 'reference'] as const) {
      this.form(key).valueChanges.pipe(debounceTime(1200)).subscribe(() => void this.saveDraft(key));
    }
  }

  // ----- step lookups -----

  step(key: StepKey): FormStep | undefined {
    return this.steps().find(s => s.key === key);
  }

  form(key: StepKey): FormGroup {
    return this.forms[key] as unknown as FormGroup;
  }

  /** The first step not yet finished: where "Continue" goes. */
  readonly resumeStep = computed<StepKey>(() => {
    const done = this.completed();
    return this.steps().find(s => !done.has(s.key))?.key ?? 'review';
  });

  // ----- entries -----

  identityEntry(type: IdType | '' = '', backRequiredFor: readonly string[] = ['aadhaar', 'passport', 'dl']) {
    return this.fb.group(
      {
        id: new FormControl<number | null>(null),
        document_type: [type as IdType | '', Validators.required],
        doc_number: [''],
        name: ['', Validators.required],
        father_name: ['', Validators.required],
        dob: ['', Validators.required],
        front_file: new FormControl<UploadedFile | null>(null, fileRequired),
        back_file: new FormControl<UploadedFile | null>(null),
      },
      { validators: identityRules(backRequiredFor) },
    );
  }

  addressEntry(isPast: boolean, proofRequired = true) {
    return this.fb.group(
      {
        id: new FormControl<number | null>(null),
        current_address: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(300)]],
        state_id: new FormControl<number | null>(null, Validators.required),
        district_id: new FormControl<number | null>(null, Validators.required),
        pincode: ['', [Validators.required, Validators.pattern(PATTERNS.pincode)]],
        landmark: [''],
        residing_from: ['', Validators.required],
        residing_to: [''],
        proof_file: new FormControl<UploadedFile | null>(null, proofRequired ? fileRequired : null),
      },
      { validators: addressDates(isPast) },
    );
  }

  educationEntry() {
    return this.fb.group({
      id: new FormControl<number | null>(null),
      course_level: ['', Validators.required],
      course_name: ['', Validators.required],
      college_name: ['', Validators.required],
      institute: ['', Validators.required],
      enrollment_number: [''],
      passing_year: ['', [Validators.required, Validators.pattern(/^(19[5-9]\d|20\d{2})$/)]],
      course_status: ['completed', Validators.required],
      cgpa: [''],
      degree_file: new FormControl<UploadedFile | null>(null, fileRequired),
      marksheet_file: new FormControl<UploadedFile | null>(null),
    });
  }

  employmentEntry(payslipsRequired = false) {
    return this.fb.group(
      {
        id: new FormControl<number | null>(null),
        company_name: ['', Validators.required],
        employee_code: [''],
        designation: ['', Validators.required],
        employment_type: ['full_time', Validators.required],
        joining_date: ['', Validators.required],
        last_date: [''],
        is_current: [false],
        hr_name: [''],
        hr_email: ['', Validators.email],
        hr_number: ['', Validators.pattern(PATTERNS.phone)],
        appointment_letter_file: new FormControl<UploadedFile | null>(null, fileRequired),
        resignation_letter_file: new FormControl<UploadedFile | null>(null),
        payslips: new FormControl<UploadedFile[]>([], {
          nonNullable: true,
          validators: payslipsRequired ? (c: AbstractControl) => (c.value?.length ? null : { required: true }) : null,
        }),
      },
      { validators: employmentDates },
    );
  }

  referenceEntry() {
    return this.fb.group({
      id: new FormControl<number | null>(null),
      reference_name: ['', Validators.required],
      association_with_reference: ['', Validators.required],
      reference_company_name: ['', Validators.required],
      reference_number: ['', [Validators.required, Validators.pattern(PATTERNS.mobile)]],
      reference_email: ['', [Validators.required, Validators.email]],
      known_since: [''],
    });
  }

  /** A new entry for a step, with that step's options applied. */
  newEntry(key: StepKey, index: number): FormGroup {
    const s = this.step(key);
    switch (key) {
      case 'identity': {
        const required = listOption(s, 'required_document_types');
        const arr = this.forms.identity.controls.entries;
        const used = arr.controls.map(g => g.controls.document_type.value as string);
        const next = required.find(t => !used.includes(t)) ?? '';
        const back = s ? listOption(s, 'back_photo_required_for') : undefined;
        return this.identityEntry(next as IdType | '', back) as unknown as FormGroup;
      }
      case 'address':
        return this.addressEntry(index > 0, s ? flagOption(s, 'proof_required') : true) as unknown as FormGroup;
      case 'education':
        return this.educationEntry() as unknown as FormGroup;
      case 'employment':
        return this.employmentEntry(flagOption(s, 'payslips_required')) as unknown as FormGroup;
      default:
        return this.referenceEntry() as unknown as FormGroup;
    }
  }

  /** Adds an entry card, up to the step's max. */
  addEntry(key: StepKey): boolean {
    const arr = this.form(key).get('entries') as FormArray<FormGroup>;
    if (arr.length >= (this.step(key)?.max ?? 1)) return false;
    arr.push(this.newEntry(key, arr.length));
    return true;
  }

  // ----- lifecycle -----

  /** Called by the invite guard once the token's config and saved steps have loaded. */
  open(token: string, config: FormConfig, saved: StepOut[]): void {
    this.token.set(token);
    this.config.set(config);
    this.reset();
    this.completed.set(new Set(config.progress.completed_steps));
    this.lastSaved.set(config.progress.last_saved_at ? new Date(config.progress.last_saved_at) : null);

    const byKey = new Map(saved.map(s => [s.step, s]));
    for (const s of this.steps()) {
      if (s.key === 'review') continue;
      const out = byKey.get(s.key);
      this.prefill(s.key);
      if (out?.data && out.status !== 'not_started') this.restore(s.key, out.data);
    }
    for (const f of Object.values(this.forms)) f.markAsPristine();
    if (config.invite.status !== 'expired') localStorage.setItem(LAST_TOKEN_KEY, token);
    this.version.update(n => n + 1);
  }

  markAttempted(key: StepKey): void {
    this.attempted.update(s => new Set(s).add(key));
  }

  /** Whether a field's error should show: touched, or its step was already attempted. */
  shows(key: StepKey, c: AbstractControl | null | undefined): boolean {
    this.version();
    return !!c && c.invalid && (c.touched || this.attempted().has(key));
  }

  // ----- saving -----

  /** Saves a draft if the step changed since its last save. Failures only show in saveState. */
  private async saveDraft(key: StepKey): Promise<void> {
    const form = this.form(key);
    if (!form.dirty || this.status() !== 'open' || !this.step(key)) return;
    await this.run(async () => {
      if (!form.dirty) return; // a complete save got there first
      const payload = this.toApi(key);
      this.saveState.set('saving');
      try {
        const out = await firstValueFrom(this.api.saveStep(this.token()!, key, false, payload));
        if (JSON.stringify(this.toApi(key)) === JSON.stringify(payload)) form.markAsPristine();
        this.applySaved(key, out, payload);
      } catch (err) {
        // A draft with a bad format (e.g. half-typed PAN) is not an error worth shouting about.
        this.saveState.set((err as ApiError).status === 422 ? 'idle' : 'error');
      }
    });
  }

  /** Save and continue: validates on the server and marks the step complete. Rejects with an ApiError. */
  saveComplete(key: StepKey): Promise<StepOut> {
    const form = this.form(key);
    form.markAsPristine(); // drop any queued draft for this step
    return this.run(async () => {
      const payload = this.toApi(key);
      this.saveState.set('saving');
      this.stepErrors.update(e => ({ ...e, [key]: undefined }));
      try {
        const out = await firstValueFrom(this.api.saveStep(this.token()!, key, true, payload));
        this.applySaved(key, out, payload);
        return out;
      } catch (err) {
        const e = err as ApiError;
        this.saveState.set(e.status === 422 ? 'idle' : 'error');
        if (e.status === 422) this.applyServerErrors(key, e.errors);
        form.markAsDirty();
        throw e;
      }
    });
  }

  submit(): Observable<SubmitResult> {
    this.submitting.set(true);
    return this.api.submit(this.token()!).pipe(
      tap({
        next: r => {
          this.submitting.set(false);
          this.config.update(c =>
            c ? { ...c, invite: { ...c.invite, status: 'submitted', reference: r.reference, submitted_at: r.submitted_at } } : c,
          );
        },
        error: (e: ApiError) => {
          this.submitting.set(false);
          // 409 lists the steps that need another look: they are no longer complete.
          const back = Object.keys(e.errors ?? {})
            .filter(k => k.startsWith('steps.'))
            .map(k => k.slice(6) as StepKey);
          if (back.length) this.completed.update(s => new Set([...s].filter(k => !back.includes(k))));
        },
      }),
    );
  }

  private applySaved(key: StepKey, out: StepOut, sent: Data): void {
    this.saveState.set('saved');
    this.lastSaved.set(out.saved_at ? new Date(out.saved_at) : new Date());
    this.completed.update(s => {
      const next = new Set(s);
      if (out.status === 'complete') next.add(key);
      else next.delete(key);
      return next;
    });
    // New entries get ids from the server; keep them so the next save updates rather than recreates.
    const ids = ((out.data?.['entries'] as { id: number }[] | undefined) ?? []).map(e => e.id);
    const arr = this.form(key).get('entries') as FormArray<FormGroup> | null;
    const sentCount = (sent['entries'] as unknown[] | undefined)?.length ?? -1;
    if (arr && ids.length === sentCount && arr.length === sentCount) {
      arr.controls.forEach((g, i) => g.get('id')?.setValue(ids[i], { emitEvent: false }));
    }
  }

  /** Puts server messages on their fields (`entries.1.company_name` → that control); the rest show on the step. */
  private applyServerErrors(key: StepKey, errors: Record<string, string>): void {
    const form = this.form(key);
    let stepMsg: string | undefined;
    for (const [field, msg] of Object.entries(errors)) {
      const c = /\.id$/.test(field) ? null : form.get(field);
      if (c && !(c instanceof FormArray)) {
        c.setErrors({ ...(c.errors ?? {}), server: msg });
        c.markAsTouched();
      } else {
        stepMsg ??= msg;
      }
    }
    this.stepErrors.update(e => ({ ...e, [key]: stepMsg }));
    this.markAttempted(key);
    this.version.update(n => n + 1);
  }

  /** Runs saves one after another, so a late draft can't overwrite a complete step. */
  private run<T>(job: () => Promise<T>): Promise<T> {
    const p = this.chain.then(job, job);
    this.chain = p.catch(() => undefined);
    return p;
  }

  // ----- mapping to and from the API -----

  private toApi(key: StepKey): Data {
    const v = this.form(key).getRawValue() as Data;
    const entries = (v['entries'] as Data[] | undefined) ?? [];
    switch (key) {
      case 'personal':
        return {
          first_name: blank(v['first_name']),
          last_name: blank(v['last_name']),
          father_name: blank(v['father_name']),
          date_of_birth: toApiDate(v['date_of_birth'] as string),
          gender: blank(v['gender']),
          marital_status: blank(v['marital_status']),
          nationality: blank(v['nationality']),
          mobile: blank(v['mobile']),
          photo_file: pathOf(v['photo_file']),
        };
      case 'identity':
        return {
          entries: entries.map(e => ({
            id: e['id'],
            document_type: blank(e['document_type']),
            doc_number: blank(text(e['doc_number']).replace(/\s+/g, '').toUpperCase()),
            name: blank(e['name']),
            father_name: blank(e['father_name']),
            dob: toApiDate(e['dob'] as string),
            front_file: pathOf(e['front_file']),
            back_file: pathOf(e['back_file']),
          })),
        };
      case 'address':
        return {
          entries: entries.map(e => ({
            id: e['id'],
            current_address: blank(e['current_address']),
            state_id: e['state_id'],
            district_id: e['district_id'],
            pincode: blank(e['pincode']),
            landmark: blank(e['landmark']),
            residing_from: toApiMonth(e['residing_from'] as string),
            residing_to: toApiMonth(e['residing_to'] as string),
            proof_file: pathOf(e['proof_file']),
          })),
        };
      case 'education':
        return {
          entries: entries.map(e => ({
            id: e['id'],
            course_level: blank(e['course_level']),
            course_name: blank(e['course_name']),
            college_name: blank(e['college_name']),
            institute: blank(e['institute']),
            enrollment_number: blank(e['enrollment_number']),
            passing_year: blank(e['passing_year']),
            course_status: blank(e['course_status']),
            cgpa: blank(e['cgpa']),
            degree_file: pathOf(e['degree_file']),
            marksheet_file: pathOf(e['marksheet_file']),
          })),
        };
      case 'employment': {
        const has = v['has_experience'] !== 'no';
        return {
          has_experience: has,
          entries: has
            ? entries.map(e => ({
                id: e['id'],
                company_name: blank(e['company_name']),
                employee_code: blank(e['employee_code']),
                designation: blank(e['designation']),
                employment_type: blank(e['employment_type']),
                joining_date: toApiDate(e['joining_date'] as string),
                last_date: e['is_current'] ? null : toApiDate(e['last_date'] as string),
                is_current: !!e['is_current'],
                hr_name: blank(e['hr_name']),
                hr_email: blank(e['hr_email']),
                hr_number: blank(e['hr_number']),
                appointment_letter_file: pathOf(e['appointment_letter_file']),
                resignation_letter_file: pathOf(e['resignation_letter_file']),
                payslips: ((e['payslips'] as UploadedFile[]) ?? []).map(f => f.path),
              }))
            : [],
        };
      }
      case 'reference':
        return {
          entries: entries.map(e => ({
            id: e['id'],
            reference_name: blank(e['reference_name']),
            association_with_reference: blank(e['association_with_reference']),
            reference_company_name: blank(e['reference_company_name']),
            reference_number: blank(e['reference_number']),
            reference_email: blank(e['reference_email']),
            known_since: blank(e['known_since']),
          })),
        };
      default:
        return {};
    }
  }

  /** Fills a step's form from what the server saved. */
  private restore(key: StepKey, d: Data): void {
    if (key === 'personal') {
      this.forms.personal.patchValue(
        {
          first_name: text(d['first_name']) || this.forms.personal.controls.first_name.value,
          last_name: text(d['last_name']) || this.forms.personal.controls.last_name.value,
          father_name: text(d['father_name']),
          date_of_birth: fromApiDate(d['date_of_birth']) || this.forms.personal.controls.date_of_birth.value,
          gender: text(d['gender']) || this.forms.personal.controls.gender.value,
          marital_status: text(d['marital_status']),
          nationality: text(d['nationality']) || 'Indian',
          mobile: text(d['mobile']) || this.forms.personal.controls.mobile.value,
          photo_file: fileOf(d['photo_file']),
        },
        { emitEvent: false },
      );
      return;
    }
    const list = (d['entries'] as Data[] | undefined) ?? [];
    if (key === 'employment') {
      const has = d['has_experience'] !== false;
      this.forms.employment.controls.has_experience.setValue(has ? 'yes' : 'no', { emitEvent: false });
      if (!has) {
        this.forms.employment.controls.entries.disable({ emitEvent: false });
        return;
      }
    }
    const arr = this.form(key).get('entries') as FormArray<FormGroup>;
    const s = this.step(key);
    const n = Math.min(Math.max(list.length, s?.min ?? 1, 1), Math.max(s?.max ?? 1, 1));
    arr.clear({ emitEvent: false });
    for (let i = 0; i < n; i++) {
      const g = this.newEntry(key, i);
      if (list[i]) g.patchValue(this.entryFromApi(key, list[i]), { emitEvent: false });
      arr.push(g, { emitEvent: false });
    }
    arr.controls.forEach(g => g.updateValueAndValidity({ emitEvent: false }));
  }

  private entryFromApi(key: StepKey, e: Data): Data {
    const out: Data = {};
    for (const [k, v] of Object.entries(e)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && !('path' in v)) continue; // expanded relations: state, district
      out[k] = v === null ? (k.endsWith('_file') || k === 'id' || k.endsWith('_id') ? null : '') : v;
    }
    if (key === 'identity') out['dob'] = fromApiDate(e['dob']);
    if (key === 'address') {
      const names: Record<string, string> = {};
      for (const [k, prefix] of [['state', 's'], ['district', 'd']] as const) {
        const ref = e[k] as { id?: number; name?: string } | null;
        if (ref?.id && ref.name) names[`${prefix}:${ref.id}`] = ref.name;
      }
      this.placeNames.update(m => ({ ...m, ...names }));
      out['residing_from'] = fromApiMonth(e['residing_from']);
      out['residing_to'] = fromApiMonth(e['residing_to']);
    }
    if (key === 'education') out['passing_year'] = text(e['passing_year']);
    if (key === 'employment') {
      out['joining_date'] = fromApiDate(e['joining_date']);
      out['last_date'] = fromApiDate(e['last_date']);
      out['is_current'] = e['is_current'] === true;
      out['payslips'] = Array.isArray(e['payslips']) ? e['payslips'] : [];
    }
    return out;
  }

  /** A fresh step: entry cards for the config's minimum, and what the employee record already has. */
  private prefill(key: StepKey): void {
    if (key === 'personal') {
      const c = this.config()!.candidate;
      this.forms.personal.patchValue(
        {
          first_name: c.first_name,
          last_name: c.last_name ?? '',
          gender: c.gender ?? '',
          date_of_birth: fromApiDate(c.date_of_birth),
          mobile: c.mobile ?? '',
        },
        { emitEvent: false },
      );
      this.forms.personal.controls.email.setValue(c.email, { emitEvent: false });
      return;
    }
    const arr = this.form(key).get('entries') as FormArray<FormGroup>;
    arr.clear({ emitEvent: false });
    const n = Math.max(this.step(key)?.min ?? 1, 1);
    for (let i = 0; i < n; i++) arr.push(this.newEntry(key, i), { emitEvent: false });
  }

  private reset(): void {
    Object.values(this.forms).forEach(f => f.reset(undefined, { emitEvent: false }));
    this.forms.employment.controls.entries.enable({ emitEvent: false });
    this.completed.set(new Set());
    this.attempted.set(new Set());
    this.stepErrors.set({});
    this.lastSaved.set(null);
    this.saveState.set('idle');
  }
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]!.toUpperCase())
    .join('');
}
