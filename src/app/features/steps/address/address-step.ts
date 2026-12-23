import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { startWith } from 'rxjs';

import { InviteService } from '@/core/invite.service';
import type { IdName } from '@/core/models';
import { type StepKey, flagOption } from '@/core/steps';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardTextareaComponent } from '@/shared/components/textarea';
import { FileUpload } from '@/shared/ui/file-upload';

import { SELECT_CLASS, StepBase } from '../step-base';

@Component({
  selector: 'app-address-step',
  imports: [ReactiveFormsModule, NgIcon, ZardButtonComponent, ZardInputComponent, ZardTextareaComponent, FileUpload],
  templateUrl: './address-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressStep extends StepBase {
  private readonly api = inject(InviteService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly key: StepKey = 'address';
  protected readonly entries = this.store.forms.address.controls.entries;
  protected readonly selectClass = SELECT_CLASS;
  protected readonly thisMonth = new Date().toISOString().slice(0, 7);

  private readonly config = computed(() => this.store.step('address'));
  protected readonly min = computed(() => this.config()?.min ?? 1);
  protected readonly max = computed(() => this.config()?.max ?? 1);
  protected readonly proofRequired = computed(() => flagOption(this.config(), 'proof_required'));

  protected readonly states = signal<IdName[]>([]);
  protected readonly lookupError = signal(false);
  /** Districts per state id, loaded when a state is chosen. */
  private readonly districtsByState = signal<Record<number, IdName[]>>({});
  /** Entry groups already wired to clear their district when the state changes. */
  private readonly wired = new WeakSet<FormGroup>();

  constructor() {
    super();
    this.loadStates();
    this.entries.valueChanges.pipe(startWith(null), takeUntilDestroyed()).subscribe(() => this.wireEntries());
  }

  protected districts(g: FormGroup): IdName[] {
    const state = g.get('state_id')?.value as number | null;
    return state ? (this.districtsByState()[state] ?? []) : [];
  }

  protected title(i: number): string {
    return i === 0 ? 'Current address' : `Previous address ${i}`;
  }

  protected add(): void {
    this.store.addEntry('address');
  }

  protected remove(i: number): void {
    this.entries.removeAt(i);
  }

  protected loadStates(): void {
    this.lookupError.set(false);
    this.api
      .states(this.store.token()!)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: s => {
          this.states.set(s);
          this.remember('s', s);
        },
        error: () => this.lookupError.set(true),
      });
  }

  private loadDistricts(stateId: number): void {
    if (this.districtsByState()[stateId]) return;
    this.api
      .districts(this.store.token()!, stateId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: d => {
          this.districtsByState.update(m => ({ ...m, [stateId]: d }));
          this.remember('d', d);
        },
        error: () => this.lookupError.set(true),
      });
  }

  private remember(prefix: 's' | 'd', list: IdName[]): void {
    this.store.placeNames.update(m => ({ ...m, ...Object.fromEntries(list.map(x => [`${prefix}:${x.id}`, x.name])) }));
  }

  /** Each entry: load districts for its state, and clear the district when the state changes. */
  private wireEntries(): void {
    for (const g of this.entries.controls) {
      const state = g.controls.state_id;
      if (state.value) this.loadDistricts(state.value);
      if (this.wired.has(g)) continue;
      this.wired.add(g);
      state.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(id => {
        g.controls.district_id.setValue(null);
        if (id) this.loadDistricts(Number(id));
      });
    }
  }

  protected id(i: number, name: string): string {
    return `addr-${i}-${name}`;
  }
}
