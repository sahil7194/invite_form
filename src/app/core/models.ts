/** Shapes of the candidate form API: docs/candidate-api-contract.md. */

/** Every response uses this envelope. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  /** 409 / 422 only: field path → message. */
  errors?: Record<string, string>;
}

/** A failed request, normalised from HttpErrorResponse. */
export interface ApiError {
  /** HTTP status; 0 when the server could not be reached. */
  status: number;
  message: string;
  errors: Record<string, string>;
}

export interface IdName {
  id: number;
  name: string;
}

export type InviteStatus = 'open' | 'submitted' | 'expired';
export type StepStatus = 'not_started' | 'draft' | 'complete';
export type FormStepKey = 'personal' | 'identity' | 'address' | 'education' | 'employment' | 'reference' | 'review';

/** One entry of the config's `steps`. */
export interface FormStepConfig {
  key: FormStepKey;
  check: string | null;
  min: number;
  max: number;
  options?: Record<string, unknown>;
}

/** GET /api/public/invites/{token} */
export interface FormConfig {
  invite: {
    status: InviteStatus;
    /** DD-MM-YYYY */
    sent_on: string;
    /** DD-MM-YYYY */
    expires_on: string;
    /** YYYY-MM-DDTHH:MM:SS */
    submitted_at: string | null;
    reference: string | null;
  };
  candidate: {
    first_name: string;
    last_name: string | null;
    gender: string | null;
    /** DD-MM-YYYY */
    date_of_birth: string | null;
    email: string;
    mobile: string | null;
    designation: string | null;
  };
  company: { id: number; name: string; logo_url: string | null };
  lot: IdName | null;
  hr_contact: { name: string; email: string } | null;
  steps: FormStepConfig[];
  progress: { completed_steps: FormStepKey[]; last_saved_at: string | null };
  upload_rules: { max_mb: number; types: string[] };
}

/** A saved step, as GET /steps and PUT /steps/{step} return it. */
export interface StepOut {
  step: FormStepKey;
  status: StepStatus;
  saved_at: string | null;
  data: Record<string, unknown> | null;
}

/** A file the candidate attached: what the uploads endpoint returns. */
export interface UploadedFile {
  path: string;
  name: string;
  size: number;
  content_type: string;
}

export interface SubmitResult {
  reference: string;
  submitted_at: string;
  checks: string[];
}

/** Upload stream: progress while sending, then the stored file. */
export type UploadEvent = { kind: 'progress'; percent: number } | { kind: 'done'; file: UploadedFile };
