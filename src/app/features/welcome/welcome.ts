import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

import { InviteStore } from '@/core/invite-store';
import { ZardButtonComponent } from '@/shared/components/button';
import { WelcomeArt } from '@/shared/ui/illustrations';

@Component({
  selector: 'app-welcome',
  imports: [RouterLink, NgIcon, DatePipe, ZardButtonComponent, WelcomeArt],
  templateUrl: './welcome.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Welcome {
  protected readonly store = inject(InviteStore);
  /** `?saved=1` after Save and exit. */
  readonly saved = input<string | undefined>();

  protected readonly checks = computed(() => this.store.steps().filter(s => s.check));
  protected readonly minutes = computed(() => this.store.steps().reduce((n, s) => n + s.minutes, 0));
  protected readonly started = computed(() => this.store.completed().size > 0);
  protected readonly resumeLabel = computed(
    () => this.store.steps().find(s => s.key === this.store.resumeStep())?.label ?? '',
  );

  protected readonly handy = [
    { icon: 'lucideIdCard', label: 'Aadhaar or PAN card' },
    { icon: 'lucideGraduationCap', label: 'Degree and marksheets' },
    { icon: 'lucideFileText', label: 'Offer and relieving letters' },
    { icon: 'lucideCamera', label: 'A passport-size photo' },
  ];
}
