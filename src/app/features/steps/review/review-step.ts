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
                { label: 'Photo', value: v.photo?.name ?? '—' },
              ],
            },
          ],
        };
      }
      case 'address': {
        const v = fm.address.getRawValue();
        const line = `${v.current_address}, ${v.district}, ${v.state} ${v.pincode}`;
        return {
          summary: `${line} · since ${this.d(v.duration_of_stay)}`,
          groups: [
            {
              rows: [
                { label: 'Address', value: v.current_address },
                { label: 'District, state', value: `${v.district}, ${v.state}` },
                { label: 'Pincode', value: v.pincode },
                { label: 'Living here since', value: this.d(v.duration_of_stay) },
                { label: 'Landmark', value: v.landmark || '—' },
                { label: 'Proof', value: v.proof_file?.name ?? '—' },
              ],
            },
          ],
        };
      }
      case 'identity': {
        const v = fm.identity.getRawValue();
        const num = v.document_type === 'aadhaar' ? `XXXX XXXX ${v.doc_number.replace(/\s/g, '').slice(-4)}` : v.doc_number;
        return {
          summary: `${ID_LABELS[v.document_type]} · ${num} · ${count(v.front_file, v.back_file)} ${count(v.front_file, v.back_file) === 1 ? 'photo' : 'photos'}`,
          groups: [
            {
              rows: [
                { label: 'ID', value: ID_LABELS[v.document_type] },
                { label: 'Number', value: num },
                { label: 'Name on card', value: v.name },
                { label: 'Date of birth', value: this.d(v.dob) },
                { label: 'Father’s name', value: v.father_name },
                { label: 'Photos', value: [v.front_file?.name, v.back_file?.name].filter(Boolean).join(', ') },
              ],
            },
          ],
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
              { label: 'Dates', value: `${this.d(e.joining_date)} – ${e.current ? 'Present' : this.d(e.last_date)}` },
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
