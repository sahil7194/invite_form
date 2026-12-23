import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { filter, map, startWith } from 'rxjs';

import { InviteStore } from '@/core/invite-store';
import type { StepKey } from '@/core/steps';
import { ZardButtonComponent } from '@/shared/components/button';
import { SiteHeader } from '@/shared/ui/site-header';

const TIPS: Record<StepKey, { title: string; text: string; icon: string }> = {
  personal: { title: 'Match your ID', text: 'Use your name exactly as printed on your government ID. It speeds up every check.', icon: 'lucideLightbulb' },
  address: { title: 'A verifier may visit', text: 'Add a landmark and a phone number someone at home will answer.', icon: 'lucideHouse' },
  identity: { title: 'Clear photos verify faster', text: 'Lay the card flat in good light, with all four corners showing and no glare.', icon: 'lucideCamera' },
  education: { title: 'Degree and marksheets', text: 'Scans from your phone are fine. Make sure the university name and year are readable.', icon: 'lucideFileText' },
  employment: { title: 'Why we ask for HR contacts', text: 'We only call them to confirm your dates and designation. Your current employer is never contacted without your say.', icon: 'lucideUsers' },
  reference: { title: 'Tell them first', text: 'Let your references know a verifier may call. It saves a few days.', icon: 'lucidePhone' },
  review: { title: 'Almost there', text: 'Once you submit, answers are locked. Use Edit on any section to fix something first.', icon: 'lucideShieldCheck' },
};

@Component({
  selector: 'app-step-shell',
  imports: [RouterOutlet, RouterLink, NgIcon, DatePipe, ZardButtonComponent, SiteHeader],
  templateUrl: './step-shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepShell {
  protected readonly store = inject(InviteStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly current = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let r = this.router.routerState.snapshot.root;
        while (r.firstChild) r = r.firstChild;
        return (r.data['step'] as StepKey | undefined) ?? 'personal';
      }),
    ),
    { initialValue: 'personal' as StepKey },
  );

  protected readonly steps = this.store.steps;
  protected readonly index = computed(() => this.steps().findIndex(s => s.key === this.current()));
  protected readonly meta = computed(() => this.steps()[this.index()] ?? this.steps()[0]);
  protected readonly tip = computed(() => TIPS[this.current()]);
  protected readonly isReview = computed(() => this.current() === 'review');
  protected readonly base = computed(() => ['/v', this.store.token() ?? '']);
  protected readonly percent = computed(() => {
    const total = this.steps().length - 1; // review isn't counted
    const done = this.steps().filter(s => s.key !== 'review' && this.store.completed().has(s.key)).length;
    return total > 0 ? Math.round((done / total) * 100) : 0;
  });
  protected readonly reachable = computed(() => {
    const resume = this.steps().findIndex(s => s.key === this.store.resumeStep());
    return (i: number) => i <= resume;
  });

  /** Count of fields to fix, shown once Continue was pressed on an invalid step. */
  protected readonly errorCount = computed(() => {
    this.store.version();
    const key = this.current();
    if (!this.store.attempted().has(key)) return 0;
    return countInvalid(this.store.form(key));
  });

  protected readonly submitError = signal('');

  protected back(): void {
    const i = this.index();
    if (i <= 0) this.router.navigate(this.base());
    else this.go(this.steps()[i - 1].key);
  }

  protected next(): void {
    const key = this.current();
    const form = this.store.form(key);
    this.store.markAttempted(key);
    form.markAllAsTouched();
    if (form.invalid) {
      afterNextRender(
        () => {
          const first = document.querySelector<HTMLElement>('main [aria-invalid="true"]');
          first?.focus();
          first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        },
        { injector: this.injector },
      );
      return;
    }
    if (key === 'review') {
      this.submit();
      return;
    }
    this.store.markComplete(key);
    this.go(this.steps()[this.index() + 1].key);
  }

  protected saveAndExit(): void {
    this.router.navigate(this.base(), { queryParams: { saved: 1 } });
  }

  private submit(): void {
    this.submitError.set('');
    this.store
      .submit()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.router.navigate([...this.base(), 'done']),
        error: () => this.submitError.set('We couldn’t submit just now. Your answers are saved. Try again in a moment.'),
      });
  }

  private go(key: StepKey): void {
    this.router.navigate([...this.base(), key]).then(() => {
      window.scrollTo({ top: 0 });
      document.querySelector<HTMLElement>('#step-title')?.focus();
    });
  }
}

/** Leaf controls that are invalid and enabled. */
function countInvalid(c: import('@angular/forms').AbstractControl): number {
  const kids = (c as { controls?: Record<string, import('@angular/forms').AbstractControl> | import('@angular/forms').AbstractControl[] })
    .controls;
  if (!kids) return c.invalid && c.enabled ? 1 : 0;
  return Object.values(kids).reduce((n, k) => n + countInvalid(k), 0);
}
