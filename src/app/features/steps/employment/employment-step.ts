import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { type StepKey, flagOption } from '@/core/steps';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { FileUpload } from '@/shared/ui/file-upload';

import { SELECT_CLASS, StepBase } from '../step-base';

export const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full time' },
  { value: 'part_time', label: 'Part time' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Internship' },
];

@Component({
  selector: 'app-employment-step',
  imports: [ReactiveFormsModule, NgIcon, ZardButtonComponent, ZardInputComponent, FileUpload],
  templateUrl: './employment-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmploymentStep extends StepBase {
  protected readonly key: StepKey = 'employment';
  protected readonly f = this.store.forms.employment;
  protected readonly entries = this.f.controls.entries;
  protected readonly types = EMPLOYMENT_TYPES;
  protected readonly selectClass = SELECT_CLASS;
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly open = signal(this.entries.length - 1);
  private readonly config = computed(() => this.store.step('employment'));
  protected readonly min = computed(() => this.config()?.min ?? 1);
  protected readonly max = computed(() => this.config()?.max ?? 1);
  /** The lot lets candidates say they haven't worked before. */
  protected readonly allowFresher = computed(() => flagOption(this.config(), 'allow_fresher'));
  protected readonly payslipsRequired = computed(() => flagOption(this.config(), 'payslips_required'));

  constructor() {
    super();
    // A restored draft keeps "I still work here"; lock the last day to match.
    this.entries.controls.forEach(g => this.toggleCurrent(g));
  }

  protected worked(): boolean {
    this.store.version();
    return this.f.controls.has_experience.value === 'yes';
  }

  protected isOpen(i: number, g: FormGroup): boolean {
    this.store.version();
    return this.open() === i || (g.invalid && this.store.attempted().has(this.key));
  }

  protected title(g: FormGroup): string {
    return (g.getRawValue() as { company_name: string }).company_name || 'New employer';
  }

  protected sub(g: FormGroup): string {
    const v = g.getRawValue() as { designation: string; joining_date: string; last_date: string; is_current: boolean };
    const yr = (d: string) => (d ? d.slice(0, 4) : '');
    const span = v.joining_date ? `${yr(v.joining_date)} – ${v.is_current ? 'now' : yr(v.last_date) || '…'}` : '';
    return [v.designation, span].filter(Boolean).join(' · ') || 'Not filled in yet';
  }

  protected toggleCurrent(g: FormGroup): void {
    const last = g.get('last_date')!;
    if (g.get('is_current')!.value) {
      last.setValue('');
      last.disable();
    } else last.enable();
  }

  protected add(): void {
    if (this.store.addEntry('employment')) this.open.set(this.entries.length - 1);
  }

  protected remove(i: number): void {
    this.entries.removeAt(i);
    this.open.set(Math.max(0, this.entries.length - 1));
  }

  protected id(i: number, name: string): string {
    return `emp-${i}-${name}`;
  }
}
