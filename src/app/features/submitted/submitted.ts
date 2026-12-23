import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

import { InviteStore } from '@/core/invite-store';
import { ZardButtonComponent } from '@/shared/components/button';
import { SubmittedArt } from '@/shared/ui/illustrations';
import { StatusPage } from '@/shared/ui/status-page';

@Component({
  selector: 'app-submitted',
  imports: [NgIcon, DatePipe, ZardButtonComponent, StatusPage, SubmittedArt],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-status-page [company]="store.invite()?.company?.name ?? ''">
      <app-submitted-art art />
      <span class="inline-flex items-center gap-1.5 self-start rounded-full bg-[#e3fcef] px-3 py-1 text-xs font-semibold text-[#006644]">
        <ng-icon name="lucideCheck" class="size-3.5" />Submitted
      </span>
      <h1 class="text-[34px] leading-[1.1] font-extrabold tracking-tight text-navy sm:text-[40px]" tabindex="-1">
        Thanks, {{ store.invite()?.employee?.first_name }}. <span class="text-primary">You’re all done.</span>
      </h1>
      <p class="text-base leading-relaxed text-muted-foreground">
        We’ve sent your details to {{ store.invite()?.company?.name }}. If anything else is needed, we’ll email
        {{ store.invite()?.employee?.email }}.
      </p>
      <dl class="flex flex-col overflow-hidden rounded-[14px] border border-border text-sm">
        <div class="flex justify-between gap-4 px-4 py-3">
          <dt class="text-muted-foreground">Reference</dt>
          <dd class="font-bold text-navy tabular-nums">{{ store.result()?.reference }}</dd>
        </div>
        <div class="flex justify-between gap-4 border-t border-border px-4 py-3">
          <dt class="text-muted-foreground">Submitted</dt>
          <dd class="font-semibold text-navy">{{ store.result()?.submitted_on | date: 'd MMM y, h:mm a' }}</dd>
        </div>
        <div class="flex justify-between gap-4 border-t border-border px-4 py-3">
          <dt class="text-muted-foreground">Checks</dt>
          <dd class="font-semibold text-navy">{{ checks() }}</dd>
        </div>
      </dl>
      <div class="flex flex-col gap-3">
        <h2 class="text-sm font-bold text-navy">What happens next</h2>
        <ol class="flex flex-col gap-2.5">
          @for (s of next; track $index) {
            <li class="flex items-start gap-3 text-sm text-body">
              <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary">{{ $index + 1 }}</span>
              {{ s }}
            </li>
          }
        </ol>
      </div>
      <button type="button" z-button zType="outline" class="h-11 self-start rounded-xl bg-white px-4 text-sm text-navy" (click)="print()">
        <ng-icon name="lucideDownload" class="size-4" />Save a copy (PDF)
      </button>
    </app-status-page>
  `,
})
export class Submitted {
  protected readonly store = inject(InviteStore);
  protected readonly checks = computed(() => `${this.store.steps().filter(s => s.check).length} checks`);
  protected readonly next = [
    'Our team checks your documents, usually within 2 working days.',
    'We contact your employers, institutions and references.',
    `${this.store.invite()?.company?.name ?? 'Your company'} receives the final report.`,
  ];

  protected print(): void {
    window.print();
  }
}
