import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import type { StepKey } from '@/core/steps';
import { ZardInputComponent } from '@/shared/components/input';
import { FileUpload } from '@/shared/ui/file-upload';

import { SELECT_CLASS, StepBase } from '../step-base';

@Component({
  selector: 'app-personal-step',
  imports: [ReactiveFormsModule, NgIcon, ZardInputComponent, FileUpload],
  templateUrl: './personal-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonalStep extends StepBase {
  protected readonly key: StepKey = 'personal';
  protected readonly f = this.store.forms.personal;
  protected readonly c = this.f.controls;
  protected readonly selectClass = SELECT_CLASS;
  protected readonly today = new Date().toISOString().slice(0, 10);

  protected readonly genders = [
    { value: 'female', label: 'Female' },
    { value: 'male', label: 'Male' },
    { value: 'other', label: 'Other' },
    { value: 'undisclosed', label: 'Prefer not to say' },
  ];
}
