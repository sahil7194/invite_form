/**
 * The API speaks DD-MM-YYYY dates and MM-YYYY months; <input type="date"> and
 * <input type="month"> speak YYYY-MM-DD and YYYY-MM. Empty values become null / ''.
 */

/** YYYY-MM-DD → DD-MM-YYYY */
export function toApiDate(v: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v ?? '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** DD-MM-YYYY → YYYY-MM-DD */
export function fromApiDate(v: unknown): string {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(typeof v === 'string' ? v : '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

/** YYYY-MM → MM-YYYY */
export function toApiMonth(v: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})$/.exec(v ?? '');
  return m ? `${m[2]}-${m[1]}` : null;
}

/** MM-YYYY → YYYY-MM */
export function fromApiMonth(v: unknown): string {
  const m = /^(\d{2})-(\d{4})$/.exec(typeof v === 'string' ? v : '');
  return m ? `${m[2]}-${m[1]}` : '';
}
