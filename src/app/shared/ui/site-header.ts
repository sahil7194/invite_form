import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

/** Top bar: BGV mark, the company that sent the link, and help. */
@Component({
  selector: 'app-site-header',
  imports: [NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="border-b border-border bg-white">
      <div class="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-8">
        <span class="flex items-center gap-2.5">
          <span class="flex size-9 items-center justify-center rounded-[10px] bg-primary text-white">
            <ng-icon name="lucideShieldCheck" class="size-5" />
          </span>
          <span class="text-[17px] font-extrabold text-navy">BGV</span>
        </span>
        @if (company()) {
          <span class="h-6 w-px bg-border" aria-hidden="true"></span>
          <span class="flex min-w-0 items-center gap-2">
            <span class="hidden size-7 items-center justify-center rounded-md bg-navy text-[11px] font-bold text-white sm:flex">{{
              initials()
            }}</span>
            <span class="truncate text-sm font-semibold text-body">{{ company() }}</span>
          </span>
        }
        <span class="flex-1"></span>
        @if (secure()) {
          <span
            class="hidden h-8 items-center gap-1.5 rounded-full border border-[#abf5d1] bg-[#e3fcef] px-3 text-xs font-semibold text-[#006644] md:inline-flex"
          >
            <ng-icon name="lucideLock" class="size-3.5" />Secure link
          </span>
        }
        <a
          [href]="'mailto:' + helpEmail()"
          class="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] font-semibold text-body hover:bg-muted"
        >
          <ng-icon name="lucideCircleHelp" class="size-4" /><span class="hidden sm:inline">Need help?</span
          ><span class="sr-only sm:hidden">Need help?</span>
        </a>
        @if (saveExit()) {
          <button
            type="button"
            class="hidden h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-[#42526e] hover:bg-muted sm:inline-flex"
            (click)="exit.emit()"
          >
            <ng-icon name="lucideLogOut" class="size-4" />Save and exit
          </button>
        }
      </div>
    </header>
  `,
})
export class SiteHeader {
  readonly company = input('');
  readonly initials = input('');
  readonly helpEmail = input('');
  readonly secure = input(false);
  readonly saveExit = input(false);
  readonly exit = output();
}
