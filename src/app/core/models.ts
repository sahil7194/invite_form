/** The checks a lot can ask for (same keys as the console's VERIFICATION_TYPES). */
export type CheckKey = 'identity' | 'address' | 'icr' | 'education' | 'employment' | 'reference' | 'pcc' | 'document';

/** What the invite link opens: who the candidate is and what the company asked for. */
export interface Invite {
  token: string;
  employee: {
    first_name: string;
    last_name: string;
    gender: string;
    date_of_birth: string; // YYYY-MM-DD
    email: string;
    mobile: string;
    designation: string;
  };
  company: { name: string; initials: string };
  lot: { name: string };
  checks: CheckKey[];
  sent_on: string; // ISO date
  expires_on: string; // ISO date
  hr_email: string;
}

export type InviteState = 'ok' | 'expired' | 'submitted';

export interface InviteResult {
  state: InviteState;
  invite: Invite;
  /** Set once the candidate has submitted. */
  reference?: string;
  submitted_on?: string;
}

/** A file the candidate attached: what the uploads endpoint returns. */
export interface UploadedFile {
  path: string;
  name: string;
  size: number;
  content_type: string;
}
