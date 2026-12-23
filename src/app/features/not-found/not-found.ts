import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

import { homeRedirect } from '@/core/guards';
import { ZardButtonComponent } from '@/shared/components/button';
import { NotFoundArt } from '@/shared/ui/illustrations';
import { StatusPage } from '@/shared/ui/status-page';

const SECONDS = 2;

/** Any unknown address. Goes home after 2 seconds unless the candidate pauses it. */
@Component({
  selector: 'app-not-found',
  imports: [NgIcon, RouterLink, ZardButtonComponent, StatusPage, NotFoundArt],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-status-page>
      <app-not-found-art art />
      <span class="self-start rounded-full bg-accent px-3 py-1 font-mono text-xs tracking-[0.06em] text-[#0747a6]">ERROR 404</span>
      <h1 class="text-[34px] leading-[1.1] font-extrabold tracking-tight text-navy sm:text-[38px]">
        Page not found. <span class="text-muted-foreground">Let’s get you back to your form.</span>
      </h1>
      <p class="text-base leading-relaxed text-muted-foreground">This address doesn’t exist. Your answers are saved, so nothing is lost.</p>

      <div class="flex flex-wrap items-center gap-3.5 rounded-[16px] border border-[#ebecf0] bg-surface-subtle px-4 py-3.5">
        <span class="relative size-[52px] shrink-0" aria-hidden="true">
          <svg width="52" height="52" viewBox="0 0 44 44" class="-rotate-90">
            <circle cx="22" cy="22" r="18" fill="none" stroke="#dfe1e6" stroke-width="4" />
            <circle cx="22" cy="22" r="18" fill="none" stroke="#0065ff" stroke-width="4" stroke-linecap="round" stroke-dasharray="113.1"
              class="transition-[stroke-dashoffset] duration-1000 ease-linear" [attr.stroke-dashoffset]="offset()" />
          </svg>
          <span class="absolute inset-0 flex items-center justify-center text-[19px] font-extrabold text-navy tabular-nums">{{ secs() }}</span>
        </span>
        <div class="min-w-0 flex-[1_1_160px]" role="status" aria-live="polite">
          <p class="text-[15px] font-bold text-navy">{{ title() }}</p>
          <p class="text-[13px] text-muted-foreground">{{ sub() }}</p>
        </div>
        @if (secs() > 0) {
          <button type="button" z-button zType="outline" class="h-10 rounded-full bg-white px-3.5 text-sm text-body" (click)="toggle()">
            <ng-icon [name]="paused() ? 'lucidePlay' : 'lucidePause'" class="size-3.5" />{{ paused() ? 'Resume' : 'Stay here' }}
          </button>
        }
      </div>

      <div class="flex flex-wrap gap-3">
        <a z-button [routerLink]="home" class="h-12 rounded-xl px-5 text-[15px] font-semibold shadow-[0_8px_20px_-8px_rgba(0,101,255,0.6)] hover:bg-primary-hover">
          <ng-icon name="lucideHouse" class="size-[18px]" />Go to home now
        </a>
      </div>
      <p class="border-t border-[#ebecf0] pt-4 text-[13px] leading-normal text-muted-foreground">
        Home is the welcome page of your verification link. Without a saved link, you’ll see the “link not valid” page instead.
      </p>
    </app-status-page>
  `,
})
export class NotFound {
  private readonly router = inject(Router);
  protected readonly home = homeRedirect();
  protected readonly secs = signal(SECONDS);
  protected readonly paused = signal(false);
  protected readonly offset = computed(() => 113.1 * (1 - this.secs() / SECONDS));
  protected readonly title = computed(() =>
    this.secs() <= 0 ? 'Opening your home page…' : this.paused() ? 'Redirect paused' : 'Taking you home',
  );
  protected readonly sub = computed(() =>
    this.secs() <= 0
      ? 'You’re being moved to the welcome page.'
      : this.paused()
        ? 'Take your time. Use the button below when you’re ready.'
        : `in ${this.secs()} ${this.secs() === 1 ? 'second' : 'seconds'}`,
  );

  constructor() {
    const timer = setInterval(() => {
      if (this.paused()) return;
      this.secs.update(s => s - 1);
      if (this.secs() <= 0) {
        clearInterval(timer);
        this.router.navigateByUrl(this.home, { replaceUrl: true });
      }
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected toggle(): void {
    this.paused.update(p => !p);
  }
}
