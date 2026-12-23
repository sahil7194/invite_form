import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';

import type { StepKey } from '@/core/steps';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardTextareaComponent } from '@/shared/components/textarea';
import { FileUpload } from '@/shared/ui/file-upload';

import { SELECT_CLASS, STATES, StepBase } from '../step-base';

@Component({
  selector: 'app-address-step',
  imports: [ReactiveFormsModule, ZardInputComponent, ZardTextareaComponent, FileUpload],
  templateUrl: './address-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressStep extends StepBase {
  protected readonly key: StepKey = 'address';
  protected readonly f = this.store.forms.address;
  protected readonly c = this.f.controls;
  protected readonly selectClass = SELECT_CLASS;
  protected readonly states = Object.keys(STATES);
  protected readonly thisMonth = new Date().toISOString().slice(0, 7);

  private readonly state = toSignal(this.c.state.valueChanges, { initialValue: this.c.state.value });
  protected readonly districts = computed(() => STATES[this.state()] ?? []);

  constructor() {
    super();
    this.c.state.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.c.district.setValue(''));
  }
}
