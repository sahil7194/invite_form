import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import type { StepKey } from '@/core/steps';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';

import { SELECT_CLASS, StepBase } from '../step-base';

export const RELATIONS = [
  { value: 'manager', label: 'Manager' },
  { value: 'colleague', label: 'Colleague' },
  { value: 'hr', label: 'HR' },
  { value: 'client', label: 'Client' },
  { value: 'professor', label: 'Professor or mentor' },
];

@Component({
  selector: 'app-reference-step',
  imports: [ReactiveFormsModule, NgIcon, ZardButtonComponent, ZardInputComponent],
  templateUrl: './reference-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferenceStep extends StepBase {
  protected readonly key: StepKey = 'reference';
  protected readonly entries = this.store.forms.reference.controls.entries;
  protected readonly relations = RELATIONS;
  protected readonly selectClass = SELECT_CLASS;

  protected add(): void {
    this.entries.push(this.store.referenceEntry());
  }

  protected remove(i: number): void {
    this.entries.removeAt(i);
  }

  protected id(i: number, name: string): string {
    return `ref-${i}-${name}`;
  }
}
