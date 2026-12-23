import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

import type { UploadedFile } from '@/core/models';
import type { StepKey, StepMeta } from '@/core/steps';

import { COURSE_LEVELS } from '../education/education-step';
import { EMPLOYMENT_TYPES } from '../employment/employment-step';
import { RELATIONS } from '../reference/reference-step';
import { StepBase } from '../step-base';

interface Row {
  label: string;
  value: string;
}
interface Group {
  title?: string;
  rows: Row[];
}
interface Section {
  meta: StepMeta;
  summary: string;
  groups: Group[];
}

const ID_LABELS: Record<string, string> = { aadhaar: 'Aadhaar', pan: 'PAN', passport: 'Passport', dl: 'Driving licence' };
const label = (list: { value: string; label: string }[], v: string) => list.find(x => x.value === v)?.label ?? v;
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const count = (...f: (UploadedFile | UploadedFile[] | null | undefined)[]) => f.flat().filter(Boolean).length;
const files = (...f: (UploadedFile | UploadedFile[] | null | undefined)[]) => {
  const n = count(...f);
  return `${n} ${n === 1 ? 'file' : 'files'}`;
};

@Component({
  selector: 'app-review-step',
  imports: [ReactiveFormsModule, RouterLink, NgIcon],
  templateUrl: './review-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewStep extends StepBase {
  protected readonly key: StepKey = 'review';
  protected readonly f = this.store.forms.review;
  protected readonly c = this.f.controls;
  protected readonly expanded = signal<StepKey | null>('personal');
  private readonly date = new DatePipe('en-US');

  protected readonly sections = computed<Section[]>(() => {
    this.store.version();
    return this.store
      .steps()
      .filter(s => s.key !== 'review')
      .map(meta => ({ meta, ...this.describe(meta.key) }));
  });

  protected toggle(k: StepKey): void {
    this.expanded.update(cur => (cur === k ? null : k));
  }

  private d(v: string, fmt = 'd MMM y'): string {
    if (!v) return '—';
    return this.date.transform(v.length === 7 ? `${v}-01` : v, v.length === 7 ? 'MMM y' : fmt) ?? v;
  }

  private describe(k: StepKey): { summary: string; groups: Group[] } {
    const fm = this.store.forms;
    switch (k) {
      case 'personal': {
        const v = fm.personal.getRawValue();
        return {
          summary: `${v.first_name} ${v.last_name} · ${this.d(v.date_of_birth)}`,
          groups: [
            {
              rows: [
                { label: 'Father’s name', value: v.father_name },
                { label: 'Gender', value: v.gender === 'undisclosed' ? 'Prefer not to say' : cap(v.gender) },
                { label: 'Nationality', value: v.nationality },
                { label: 'Mobile', value: `+91 ${v.mobile}` },
                { label: 'Email', value: v.email },
                { label: 'Photo', value: v.photo_file?.name ?? '—' },
              ],
            },
          ],
        };
      }
      case 'address': {
        const list = fm.address.controls.entries.getRawValue();
        const names = this.store.placeNames();
        const place = (e: (typeof list)[number]) =>
          [names[`d:${e.district_id}`], names[`s:${e.state_id}`]].filter(Boolean).join(', ');
        const span = (e: (typeof list)[number]) => `${this.d(e.residing_from)} – ${e.residing_to ? this.d(e.residing_to) : 'now'}`;
        return {
          summary: list.map(e => `${place(e)} ${e.pincode}`.trim()).join(' · '),
          groups: list.map((e, i) => ({
            title: i === 0 ? 'Current address' : `Previous address ${i}`,
            rows: [
              { label: 'Address', value: e.current_address },
              { label: 'District, state', value: place(e) || '—' },
              { label: 'PIN code', value: e.pincode },
              { label: 'Lived here', value: span(e) },
              { label: 'Landmark', value: e.landmark || '—' },
              { label: 'Proof', value: e.proof_file?.name ?? '—' },
            ],
          })),
        };
      }
      case 'identity': {
        const list = fm.identity.controls.entries.getRawValue();
        const num = (e: (typeof list)[number]) =>
          e.document_type === 'aadhaar' ? `XXXX XXXX ${e.doc_number.replace(/\s/g, '').slice(-4)}` : e.doc_number;
        const kind = (e: (typeof list)[number]) => (e.document_type ? ID_LABELS[e.document_type] : 'ID');
        return {
          summary: list.map(e => `${kind(e)} · ${num(e)}`).join(' · '),
          groups: list.map(e => ({
            title: kind(e),
            rows: [
              { label: 'Number', value: num(e) },
              { label: 'Name on card', value: e.name },
              { label: 'Date of birth', value: this.d(e.dob) },
              { label: 'Father’s name', value: e.father_name },
              { label: 'Photos', value: [e.front_file?.name, e.back_file?.name].filter(Boolean).join(', ') },
            ],
          })),
        };
      }
      case 'education': {
        const list = fm.education.controls.entries.getRawValue();
        return {
          summary: `${list.map(e => e.course_name).join(' · ')} · ${files(...list.flatMap(e => [e.degree_file, e.marksheet_file]))}`,
          groups: list.map(e => ({
            title: e.course_name,
            rows: [
              { label: 'Level', value: label(COURSE_LEVELS, e.course_level) },
              { label: 'College', value: e.college_name },
              { label: 'University or board', value: e.institute },
              { label: 'Passing year', value: e.passing_year },
              { label: 'Grade', value: e.cgpa || '—' },
              { label: 'Files', value: [e.degree_file?.name, e.marksheet_file?.name].filter(Boolean).join(', ') },
            ],
          })),
        };
      }
      case 'employment': {
        if (fm.employment.controls.has_experience.value === 'no') {
          return { summary: 'Fresher · no previous employers', groups: [{ rows: [{ label: 'Worked before', value: 'No' }] }] };
        }
        const list = fm.employment.controls.entries.getRawValue();
        return {
          summary: `${list.map(e => e.company_name).join(' · ')} · ${files(...list.flatMap(e => [e.appointment_letter_file, e.resignation_letter_file, e.payslips]))}`,
          groups: list.map(e => ({
            title: e.company_name,
            rows: [
              { label: 'Designation', value: e.designation },
              { label: 'Type', value: label(EMPLOYMENT_TYPES, e.employment_type) },
              { label: 'Dates', value: `${this.d(e.joining_date)} – ${e.is_current ? 'Present' : this.d(e.last_date)}` },
              { label: 'Employee ID', value: e.employee_code || '—' },
              { label: 'HR contact', value: [e.hr_name, e.hr_email, e.hr_number].filter(Boolean).join(' · ') || '—' },
              { label: 'Files', value: files(e.appointment_letter_file, e.resignation_letter_file, e.payslips) },
            ],
          })),
        };
      }
      case 'reference': {
        const list = fm.reference.controls.entries.getRawValue();
        return {
          summary: list.map(r => `${r.reference_name} (${label(RELATIONS, r.association_with_reference).toLowerCase()})`).join(' · '),
          groups: list.map(r => ({
            title: r.reference_name,
            rows: [
              { label: 'Relation', value: label(RELATIONS, r.association_with_reference) },
              { label: 'Company', value: r.reference_company_name },
              { label: 'Mobile', value: `+91 ${r.reference_number}` },
              { label: 'Email', value: r.reference_email },
            ],
          })),
        };
      }
      default:
        return { summary: '', groups: [] };
    }
  }
}
