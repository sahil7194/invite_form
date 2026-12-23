import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

import { InvalidLinkArt } from '@/shared/ui/illustrations';
import { StatusPage } from '@/shared/ui/status-page';

/** A token that is missing, malformed, someone else's, or replaced by a newer invite. Shows nothing about anyone. */
@Component({
  selector: 'app-invalid-link',
  imports: [NgIcon, RouterLink, StatusPage, InvalidLinkArt],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-status-page artClass="bg-[#fff3f0]">
      <app-invalid-link-art art />
      @if (reason() && retry()) {
      <span class="self-start rounded-full bg-[#fff7d6] px-3 py-1 font-mono text-xs tracking-[0.06em] text-[#7f5f01]">COULDN’T LOAD</span>
      <h1 class="text-[34px] leading-[1.1] font-extrabold tracking-tight text-navy sm:text-[38px]">
        We couldn’t open your form. <span class="text-muted-foreground">Your link is fine.</span>
      </h1>
      <p class="text-base leading-relaxed text-muted-foreground">
        {{ reason() === 'busy' ? 'We’ve had a lot of requests from this network. Wait a minute, then try again.' : 'Check your internet connection, then try again. Anything you saved is still there.' }}
      </p>
      <a [routerLink]="['/v', retry()]"
        class="inline-flex h-12 items-center gap-2 self-start rounded-xl bg-primary px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,101,255,0.6)] hover:bg-primary-hover focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        <ng-icon name="lucideRotateCw" class="size-[18px]" />Try again
      </a>
      } @else {
      <span class="self-start rounded-full bg-[#ffebe6] px-3 py-1 font-mono text-xs tracking-[0.06em] text-[#ae2a19]">LINK NOT VALID</span>
      <h1 class="text-[34px] leading-[1.1] font-extrabold tracking-tight text-navy sm:text-[38px]">
        We couldn’t open your form. <span class="text-muted-foreground">This link isn’t valid.</span>
      </h1>
      <p class="text-base leading-relaxed text-muted-foreground">
        Verification links work only for the person they were sent to. Nothing has been shared, and no details were opened.
      </p>
      <div class="flex flex-col overflow-hidden rounded-[16px] border border-border">
        <p class="border-b border-[#ebecf0] bg-surface-subtle px-4 py-3 text-[13px] font-bold text-navy">This usually happens when</p>
        <ul>
          @for (r of reasons; track r.text; let first = $first) {
            <li class="flex items-start gap-3 px-4 py-3 text-sm leading-normal text-body" [class.border-t]="!first" [class.border-[#ebecf0]]="!first">
              <ng-icon [name]="r.icon" class="mt-0.5 size-[18px] shrink-0 text-primary" />{{ r.text }}
            </li>
          }
        </ul>
      </div>
      <a
        href="mailto:?subject=New%20background%20verification%20link"
        class="inline-flex h-12 items-center gap-2 self-start rounded-xl bg-primary px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,101,255,0.6)] hover:bg-primary-hover focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ng-icon name="lucideMail" class="size-[18px]" />Ask HR for a new link
      </a>
      <p class="border-t border-[#ebecf0] pt-4 text-[13px] text-muted-foreground">
        Still stuck? Reply to the invite email and mention reference <span class="font-mono text-navy">ERR-TOKEN</span>.
      </p>
      }
    </app-status-page>
  `,
})
export class InvalidLink {
  /** Query params: set when the server couldn't be reached (error) or rate-limited (busy). */
  readonly reason = input<'error' | 'busy' | undefined>();
  readonly retry = input<string | undefined>();

  protected readonly reasons = [
    { icon: 'lucideLink2Off', text: 'The link was only partly copied. Open it straight from the email instead.' },
    { icon: 'lucideMailCheck', text: 'A newer invite was sent. Older links stop working, so use the latest email.' },
    { icon: 'lucideUsers', text: 'Someone forwarded you their link. Each candidate gets their own.' },
  ];
}
