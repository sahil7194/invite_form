import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

import { InviteStore } from '@/core/invite-store';
import { ExpiredArt } from '@/shared/ui/illustrations';
import { StatusPage } from '@/shared/ui/status-page';

@Component({
  selector: 'app-expired',
  imports: [NgIcon, DatePipe, StatusPage, ExpiredArt],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-status-page [company]="invite()?.company?.name ?? ''" artClass="bg-[#fffaf0]">
      <app-expired-art art />
      <span class="inline-flex items-center gap-1.5 self-start rounded-full bg-[#fff0b3] px-3 py-1 text-xs font-semibold text-[#7a4b00]">
        <ng-icon name="lucideClock" class="size-3.5" />Link expired
      </span>
      <h1 class="text-[34px] leading-[1.1] font-extrabold tracking-tight text-navy sm:text-[40px]">
        This link has expired. <span class="text-muted-foreground">Your answers are safe.</span>
      </h1>
      <p class="text-base leading-relaxed text-muted-foreground">
        For your security, verification links work for 14 days. Ask {{ invite()?.company?.name ?? 'your company' }}’s HR team for a
        new one. Everything you’ve already filled in will still be there.
      </p>
      @if (invite(); as inv) {
        <dl class="flex flex-col overflow-hidden rounded-[14px] border border-border text-sm">
          <div class="flex justify-between gap-4 px-4 py-3">
            <dt class="text-muted-foreground">Link sent</dt>
            <dd class="font-semibold text-navy">{{ inv.sent_on | date: 'd MMM y' }}</dd>
          </div>
          <div class="flex justify-between gap-4 border-t border-border px-4 py-3">
            <dt class="text-muted-foreground">Expired</dt>
            <dd class="font-semibold text-navy">{{ inv.expires_on | date: 'd MMM y' }}</dd>
          </div>
        </dl>
      }
      <a
        [href]="mailto()"
        class="inline-flex h-12 items-center gap-2 self-start rounded-xl bg-primary px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,101,255,0.6)] hover:bg-primary-hover focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ng-icon name="lucideMail" class="size-[18px]" />Ask HR for a new link
      </a>
    </app-status-page>
  `,
})
export class Expired {
  private readonly store = inject(InviteStore);
  protected readonly invite = computed(() => (this.store.result()?.state === 'expired' ? this.store.invite() : null));
  protected readonly mailto = computed(() => {
    const inv = this.invite();
    const subject = encodeURIComponent('New background verification link');
    return inv ? `mailto:${inv.hr_email}?subject=${subject}` : `mailto:?subject=${subject}`;
  });
}
