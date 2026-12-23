import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

import { InviteStore } from '@/core/invite-store';
import { InviteService } from '@/core/invite.service';
import type { ApiError, UploadedFile } from '@/core/models';
import { ZardButtonComponent } from '@/shared/components/button';
import { noopFn } from '@/shared/utils/noop';

/** Same rule as POST /api/uploads: JPG, PNG, WebP, GIF or PDF, at most 10 MB. */
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,application/pdf';
const MAX_BYTES = 10 * 1024 * 1024;

interface Pending {
  id: number;
  name: string;
  progress: number;
}

let nextId = 0;

/**
 * Drop zone and file cards for one document. Its value is the uploaded file
 * (or a list of them with `multiple`), in the uploads endpoint's shape.
 */
@Component({
  selector: 'app-file-upload',
  imports: [NgIcon, ZardButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FileUpload), multi: true }],
  template: `
    <div class="flex flex-col gap-2.5">
      @if (files().length || pending().length) {
        <ul class="grid gap-2.5" [class.sm:grid-cols-2]="multiple()">
          @for (f of files(); track f.path) {
            <li class="flex items-center gap-3 rounded-xl border border-border bg-white p-3">
              <span
                class="flex h-10 w-9 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
                [class]="isPdf(f) ? 'bg-[#de350b]' : 'bg-primary'"
                aria-hidden="true"
                >{{ isPdf(f) ? 'PDF' : 'IMG' }}</span
              >
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-sm font-semibold text-navy">{{ f.name }}</span>
                <span class="flex items-center gap-1 text-xs text-muted-foreground">
                  <ng-icon name="lucideCircleCheck" class="size-3.5 text-[#00875a]" />{{ size(f.size) }} · Uploaded
                </span>
              </span>
              <button
                type="button"
                z-button
                zType="ghost"
                zSize="icon"
                class="size-9 text-muted-foreground"
                [attr.aria-label]="'Remove ' + f.name"
                (click)="remove(f)"
              >
                <ng-icon name="lucideX" />
              </button>
            </li>
          }
          @for (p of pending(); track p.id) {
            <li class="flex items-center gap-3 rounded-xl border border-border bg-white p-3">
              <span class="flex h-10 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-primary" aria-hidden="true">
                <ng-icon name="lucideLoaderCircle" class="size-4 animate-spin" />
              </span>
              <span class="flex min-w-0 flex-1 flex-col gap-1.5">
                <span class="truncate text-sm font-semibold text-navy">{{ p.name }}</span>
                <span class="flex items-center gap-2">
                  <span
                    class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    [attr.aria-valuenow]="p.progress"
                    [attr.aria-label]="'Uploading ' + p.name"
                  >
                    <span class="block h-full rounded-full bg-primary transition-all" [style.width.%]="p.progress"></span>
                  </span>
                  <span class="w-9 text-right text-xs text-muted-foreground tabular-nums">{{ p.progress }}%</span>
                </span>
              </span>
            </li>
          }
        </ul>
      }

      @if (canAdd()) {
        <label
          class="flex cursor-pointer flex-wrap items-center gap-3.5 rounded-xl border-[1.5px] border-dashed p-4 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
          [class]="
            dragging()
              ? 'border-primary bg-accent'
              : invalid()
                ? 'border-destructive bg-[#fff8f6]'
                : 'border-[#a5adba] bg-surface-subtle hover:border-primary hover:bg-accent/60'
          "
          (dragover)="onDrag($event, true)"
          (dragleave)="onDrag($event, false)"
          (drop)="onDrop($event)"
        >
          <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
            <ng-icon [name]="camera() ? 'lucideCamera' : 'lucideUpload'" class="size-5" />
          </span>
          <span class="flex min-w-0 flex-[1_1_200px] flex-col">
            <span class="text-sm font-semibold text-navy">{{ label() }}</span>
            <span class="text-xs text-muted-foreground">{{ hint() || 'Drag a file here, or browse. PDF, JPG or PNG, up to 10 MB.' }}</span>
          </span>
          <span class="inline-flex h-10 items-center rounded-lg border border-input bg-white px-3.5 text-sm font-semibold text-navy"
            >Browse files</span
          >
          <input
            type="file"
            class="sr-only"
            [id]="inputId()"
            [accept]="acceptList()"
            [multiple]="multiple()"
            [attr.aria-describedby]="describedBy() || null"
            [attr.aria-invalid]="invalid() || null"
            [disabled]="disabled()"
            (change)="onPick($event)"
            (blur)="onTouched()"
          />
        </label>
      }
      @if (error()) {
        <p class="flex items-center gap-1.5 text-[13px] text-[#bf2600]" role="alert">
          <ng-icon name="lucideCircleAlert" class="size-4" />{{ error() }}
        </p>
      }
    </div>
  `,
})
export class FileUpload implements ControlValueAccessor {
  private readonly api = inject(InviteService);
  private readonly store = inject(InviteStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly label = input.required<string>();
  readonly hint = input('');
  readonly inputId = input.required<string>();
  readonly describedBy = input('');
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Shows a camera icon: the document is usually photographed. */
  readonly camera = input(false, { transform: booleanAttribute });
  /** Set by the parent when the field's error is showing. */
  readonly invalid = input(false);
  readonly max = input(6);
  /** Accept photos only (JPG, PNG, WebP, GIF). */
  readonly imagesOnly = input(false, { transform: booleanAttribute });

  protected readonly acceptList = computed(() => (this.imagesOnly() ? ACCEPT.split(',').filter(t => t.startsWith('image/')).join(',') : ACCEPT));
  protected readonly files = signal<UploadedFile[]>([]);
  protected readonly pending = signal<Pending[]>([]);
  protected readonly dragging = signal(false);
  protected readonly disabled = signal(false);
  protected readonly error = signal('');

  protected readonly canAdd = computed(() => {
    const count = this.files().length + this.pending().length;
    return this.multiple() ? count < this.max() : count === 0;
  });

  private onChange: (v: UploadedFile | UploadedFile[] | null) => void = noopFn;
  protected onTouched: () => void = noopFn;

  writeValue(v: UploadedFile | UploadedFile[] | null): void {
    this.files.set(Array.isArray(v) ? v : v ? [v] : []);
  }
  registerOnChange(fn: (v: UploadedFile | UploadedFile[] | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.disabled.set(d);
  }

  protected isPdf(f: UploadedFile): boolean {
    return f.content_type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
  }

  protected size(bytes: number): string {
    return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  protected onDrag(e: DragEvent, over: boolean): void {
    e.preventDefault();
    this.dragging.set(over);
  }

  protected onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    this.take(Array.from(e.dataTransfer?.files ?? []));
  }

  protected onPick(e: Event): void {
    const el = e.target as HTMLInputElement;
    this.take(Array.from(el.files ?? []));
    el.value = '';
  }

  protected remove(f: UploadedFile): void {
    this.files.update(list => list.filter(x => x.path !== f.path));
    this.emit();
    this.onTouched();
  }

  private take(list: File[]): void {
    if (this.disabled()) return;
    this.error.set('');
    const room = this.multiple() ? this.max() - this.files().length - this.pending().length : 1;
    for (const file of list.slice(0, Math.max(0, room))) {
      if (!this.acceptList().split(',').includes(file.type)) {
        this.error.set(this.imagesOnly() ? `${file.name} isn’t a photo. Use a JPG, PNG, WebP or GIF.` : `${file.name} isn’t a PDF, JPG, PNG, WebP or GIF.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        this.error.set(`${file.name} is over 10 MB. Try a smaller scan or photo.`);
        continue;
      }
      this.upload(file);
    }
  }

  private upload(file: File): void {
    const id = ++nextId;
    this.pending.update(p => [...p, { id, name: file.name, progress: 2 }]);
    const set = (progress: number) => this.pending.update(p => p.map(x => (x.id === id ? { ...x, progress } : x)));
    this.api
      .upload(this.store.token()!, file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: e => {
          if (e.kind === 'progress') {
            set(Math.min(96, Math.max(2, e.percent)));
            return;
          }
          this.pending.update(p => p.filter(x => x.id !== id));
          this.files.update(f => [...f, e.file]);
          this.emit();
          this.onTouched();
        },
        error: (err: ApiError) => {
          this.pending.update(p => p.filter(x => x.id !== id));
          this.error.set(
            err.status === 413 || err.status === 415 || err.status === 429 || err.status === 422
              ? `${file.name}: ${err.message}`
              : `${file.name} didn’t upload. Check your connection and try again.`,
          );
        },
      });
  }

  private emit(): void {
    const f = this.files();
    this.onChange(this.multiple() ? f : (f[0] ?? null));
  }
}
