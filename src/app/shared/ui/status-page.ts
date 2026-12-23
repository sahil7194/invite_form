import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

/** Split card for end and error pages: illustration on one side, message on the other. */
@Component({
  selector: 'app-status-page',
  imports: [NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col gap-6 bg-background px-4 py-6 sm:px-12 sm:py-8">
      <header class="flex items-center gap-3">
        <span class="flex size-9 items-center justify-center rounded-[10px] bg-primary text-white"><ng-icon name="lucideShieldCheck" class="size-5" /></span>
        <span class="text-[17px] font-extrabold text-navy">BGV</span>
        @if (company()) {
          <span class="h-6 w-px bg-border" aria-hidden="true"></span>
          <span class="text-sm font-semibold text-body">{{ company() }}</span>
        } @else {
          <span class="text-sm text-muted-foreground">Background verification</span>
        }
      </header>
      <div class="flex flex-1 items-center justify-center">
        <main
          class="flex w-full max-w-[1120px] flex-wrap overflow-hidden rounded-[28px] border border-border bg-white shadow-[0_40px_90px_-40px_rgba(9,30,66,0.35)]"
        >
          <div class="flex min-w-0 flex-[1_1_420px] items-center" [class]="artClass()">
            <div class="mx-auto w-full max-w-[520px]"><ng-content select="[art]" /></div>
          </div>
          <div class="flex min-w-0 flex-[1_1_460px] flex-col justify-center gap-6 p-7 sm:p-12">
            <ng-content />
          </div>
        </main>
      </div>
    </div>
  `,
})
export class StatusPage {
  readonly company = input('');
  /** Background behind the illustration. */
  readonly artClass = input('bg-[#eef5ff]');
}
