import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { type FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import type { IdType } from '@/core/invite-store';
import { type StepKey, listOption } from '@/core/steps';
import { ZardButtonComponent } from '@/shared/components/button';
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

export const ID_OPTIONS: IdOption[] = [
  { value: 'aadhaar', label: 'Aadhaar', hint: '12 digits', numberLabel: 'Aadhaar number', placeholder: '1234 5678 9012', format: 'Enter the 12 digits on your Aadhaar.', band: '#ff991f', body: '#fff7e6', maxlength: 14 },
  { value: 'pan', label: 'PAN card', hint: '10 characters', numberLabel: 'PAN', placeholder: 'ABCDE1234F', format: 'A PAN looks like ABCDE1234F.', band: '#0065ff', body: '#e9f2ff', maxlength: 10 },
  { value: 'passport', label: 'Passport', hint: '1 letter + 7 digits', numberLabel: 'Passport number', placeholder: 'K1234567', format: 'A passport number looks like K1234567.', band: '#172b4d', body: '#ebecf0', maxlength: 8 },
  { value: 'dl', label: 'Driving licence', hint: 'State code + 13 digits', numberLabel: 'Licence number', placeholder: 'MH14 2011 0062821', format: 'A licence number looks like MH14 2011 0062821.', band: '#00875a', body: '#e3fcef', maxlength: 18 },
];

@Component({
  selector: 'app-identity-step',
  imports: [ReactiveFormsModule, NgIcon, ZardButtonComponent, ZardInputComponent, FileUpload],
  templateUrl: './identity-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentityStep extends StepBase {
  protected readonly key: StepKey = 'identity';
  protected readonly entries = this.store.forms.identity.controls.entries;
  protected readonly today = new Date().toISOString().slice(0, 10);

  private readonly config = computed(() => this.store.step('identity'));
  protected readonly min = computed(() => this.config()?.min ?? 1);
  protected readonly max = computed(() => this.config()?.max ?? 1);
  /** ID types this lot accepts, in display order. */
  protected readonly options = computed(() => {
    const allowed = listOption(this.config(), 'document_types');
    return allowed.length ? ID_OPTIONS.filter(o => allowed.includes(o.value)) : ID_OPTIONS;
  });
  protected readonly required = computed(() => listOption(this.config(), 'required_document_types'));
  private readonly backFor = computed(() => listOption(this.config(), 'back_photo_required_for'));
  protected readonly requiredLabels = computed(() =>
    this.required()
      .map(t => ID_OPTIONS.find(o => o.value === t)?.label ?? t)
      .join(' and '),
  );

  constructor() {
    super();
    // Start each card from what the candidate gave on Personal; they fix it if the card differs.
    const p = this.store.forms.personal.getRawValue();
    for (const g of this.entries.controls) {
      const c = g.controls;
      if (!c.name.value) c.name.setValue(`${p.first_name} ${p.last_name}`.trim(), { emitEvent: false });
      if (!c.dob.value) c.dob.setValue(p.date_of_birth, { emitEvent: false });
      if (!c.father_name.value) c.father_name.setValue(p.father_name, { emitEvent: false });
    }
  }

  protected selected(g: FormGroup): IdOption | undefined {
    this.store.version();
    return ID_OPTIONS.find(o => o.value === g.get('document_type')?.value);
  }

  /** Another card already uses this type. */
  protected takenElsewhere(i: number, type: IdType): boolean {
    this.store.version();
    return this.entries.controls.some((g, j) => j !== i && g.controls.document_type.value === type);
  }

  protected needsBack(g: FormGroup): boolean {
    const t = this.selected(g)?.value;
    return !!t && this.backFor().includes(t);
  }

  protected title(g: FormGroup, i: number): string {
    return this.selected(g)?.label ?? `ID ${i + 1}`;
  }

  protected add(): void {
    if (!this.store.addEntry('identity')) return;
    const p = this.store.forms.personal.getRawValue();
    const g = this.entries.at(this.entries.length - 1);
    g.patchValue({ name: `${p.first_name} ${p.last_name}`.trim(), dob: p.date_of_birth, father_name: p.father_name });
  }

  protected remove(i: number): void {
    this.entries.removeAt(i);
  }

  /** PAN, passport and licence numbers are upper case. */
  protected upper(g: FormGroup): void {
    const c = g.get('doc_number')!;
    const v = c.value as string;
    if (g.get('document_type')?.value !== 'aadhaar' && v !== v.toUpperCase()) c.setValue(v.toUpperCase());
  }

  protected id(i: number, name: string): string {
    return `id-${i}-${name}`;
  }
}
