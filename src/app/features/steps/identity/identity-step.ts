import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import type { IdType } from '@/core/invite-store';
import type { StepKey } from '@/core/steps';
import { ZardInputComponent } from '@/shared/components/input';
import { FileUpload } from '@/shared/ui/file-upload';

import { StepBase } from '../step-base';

interface IdOption {
  value: IdType;
  label: string;
  hint: string;
  numberLabel: string;
  placeholder: string;
  format: string;
  /** Colours of the small card drawing. */
  band: string;
  body: string;
  maxlength: number;
}

const OPTIONS: IdOption[] = [
  { value: 'aadhaar', label: 'Aadhaar', hint: '12 digits', numberLabel: 'Aadhaar number', placeholder: '1234 5678 9012', format: 'Enter the 12 digits on your Aadhaar.', band: '#ff991f', body: '#fff7e6', maxlength: 14 },
  { value: 'pan', label: 'PAN card', hint: '10 characters', numberLabel: 'PAN', placeholder: 'ABCDE1234F', format: 'A PAN looks like ABCDE1234F.', band: '#0065ff', body: '#e9f2ff', maxlength: 10 },
  { value: 'passport', label: 'Passport', hint: '1 letter + 7 digits', numberLabel: 'Passport number', placeholder: 'K1234567', format: 'A passport number looks like K1234567.', band: '#172b4d', body: '#ebecf0', maxlength: 8 },
  { value: 'dl', label: 'Driving licence', hint: 'State code + 13 digits', numberLabel: 'Licence number', placeholder: 'MH12 2019 0012345', format: 'A licence number looks like MH12 2019 0012345.', band: '#00875a', body: '#e3fcef', maxlength: 18 },
];

@Component({
  selector: 'app-identity-step',
  imports: [ReactiveFormsModule, NgIcon, ZardInputComponent, FileUpload],
  templateUrl: './identity-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentityStep extends StepBase {
  protected readonly key: StepKey = 'identity';
  protected readonly f = this.store.forms.identity;
  protected readonly c = this.f.controls;
  protected readonly options = OPTIONS;
  protected readonly today = new Date().toISOString().slice(0, 10);

  private readonly type = toSignal(this.c.document_type.valueChanges, { initialValue: this.c.document_type.value });
  protected readonly selected = computed(() => OPTIONS.find(o => o.value === this.type()) ?? OPTIONS[0]);
  protected readonly needsBack = computed(() => this.type() !== 'pan');

  constructor() {
    super();
    // Start from what the candidate gave on Personal; they fix it if the card differs.
    const p = this.store.forms.personal.getRawValue();
    if (!this.c.name.value) this.c.name.setValue(`${p.first_name} ${p.last_name}`.trim());
    if (!this.c.dob.value) this.c.dob.setValue(p.date_of_birth);
    if (!this.c.father_name.value) this.c.father_name.setValue(p.father_name);
  }

  /** PAN, passport and licence numbers are upper case. */
  protected upper(): void {
    const v = this.c.doc_number.value;
    if (this.type() !== 'aadhaar' && v !== v.toUpperCase()) this.c.doc_number.setValue(v.toUpperCase());
  }
}
