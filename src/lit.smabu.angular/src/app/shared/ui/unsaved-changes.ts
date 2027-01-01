import { Directive, ElementRef, HostListener, inject, Injectable, OnDestroy, OnInit } from '@angular/core';
import { FormGroupDirective } from '@angular/forms';
import { CanDeactivateFn } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class UnsavedChanges {
  private forms = new Set<FormGroupDirective>();

  register(form: FormGroupDirective): void { this.forms.add(form); }
  unregister(form: FormGroupDirective): void { this.forms.delete(form); }
  get dirty(): boolean { return Array.from(this.forms).some((form) => form.dirty); }
  confirmDiscard(): boolean {
    return !this.dirty || window.confirm('Ungespeicherte Änderungen verwerfen?');
  }
}

@Directive({ selector: 'form[appUnsavedChanges]' })
export class UnsavedChangesDirective implements OnInit, OnDestroy {
  private readonly changes = inject(UnsavedChanges);
  private readonly form = inject(FormGroupDirective);
  private readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef);

  ngOnInit(): void { this.changes.register(this.form); }
  ngOnDestroy(): void { this.changes.unregister(this.form); }

  @HostListener('input')
  @HostListener('change')
  markDirty(): void { this.form.form.markAsDirty(); }

  @HostListener('submit')
  focusInvalid(): void {
    if (this.form.invalid) {
      queueMicrotask(() => this.element.nativeElement.querySelector<HTMLElement>('input.ng-invalid, textarea.ng-invalid, mat-select.ng-invalid')?.focus());
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent): void {
    if (this.form.dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
}

export const unsavedChangesGuard: CanDeactivateFn<unknown> = () => inject(UnsavedChanges).confirmDiscard();
