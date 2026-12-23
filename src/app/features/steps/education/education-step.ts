import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { type StepKey, listOption } from '@/core/steps';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { FileUpload } from '@/shared/ui/file-upload';

import { SELECT_CLASS, StepBase } from '../step-base';

export const COURSE_LEVELS = [
  { value: 'doctorate', label: 'Doctorate (PhD)' },
  { value: 'masters', label: 'Master’s degree' },
  { value: 'bachelors', label: 'Bachelor’s degree' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'class_12', label: 'Class 12' },
  { value: 'class_10', label: 'Class 10' },
];

@Component({
  selector: 'app-education-step',
  imports: [ReactiveFormsModule, NgIcon, ZardButtonComponent, ZardInputComponent, FileUpload],
  templateUrl: './education-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EducationStep extends StepBase {
  protected readonly key: StepKey = 'education';
  protected readonly entries = this.store.forms.education.controls.entries;
  private readonly config = computed(() => this.store.step('education'));
  protected readonly min = computed(() => this.config()?.min ?? 1);
  protected readonly max = computed(() => this.config()?.max ?? 1);
  /** Course levels this lot accepts. */
  protected readonly levels = computed(() => {
    const allowed = listOption(this.config(), 'course_levels');
    return allowed.length ? COURSE_LEVELS.filter(l => allowed.includes(l.value)) : COURSE_LEVELS;
  });
  protected readonly selectClass = SELECT_CLASS;
  protected readonly maxYear = new Date().getFullYear() + 6;
  protected readonly open = signal(this.entries.length - 1);

  protected isOpen(i: number, g: FormGroup): boolean {
    this.store.version();
    return this.open() === i || (g.invalid && this.store.attempted().has(this.key));
  }

  protected title(g: FormGroup): string {
    const v = g.getRawValue() as { course_name: string; course_level: string };
    return v.course_name || COURSE_LEVELS.find(l => l.value === v.course_level)?.label || 'New qualification';
  }

  protected sub(g: FormGroup): string {
    const v = g.getRawValue() as { college_name: string; passing_year: string };
    return [v.college_name, v.passing_year].filter(Boolean).join(' · ') || 'Not filled in yet';
  }

  protected add(): void {
    if (this.store.addEntry('education')) this.open.set(this.entries.length - 1);
  }

  protected remove(i: number): void {
    this.entries.removeAt(i);
    this.open.set(Math.max(0, this.entries.length - 1));
  }

  protected id(i: number, name: string): string {
    return `edu-${i}-${name}`;
  }
}
