import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { UnsavedChanges, UnsavedChangesDirective, unsavedChangesGuard } from './unsaved-changes';

@Component({
  imports: [ReactiveFormsModule, UnsavedChangesDirective],
  template: `<form [formGroup]="form" appUnsavedChanges><input formControlName="name"><input aria-label="Preis"><button type="submit">Speichern</button></form>`,
})
class Editor {
  readonly form = new FormGroup({ name: new FormControl('', { nonNullable: true, validators: Validators.required }) });
}
@Component({ template: 'Andere Seite' })
class OtherPage {}

describe('unsaved changes', () => {
  it('protects price input, allows confirmed navigation and unregisters the form', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([
      { path: 'edit', component: Editor, canDeactivate: [unsavedChangesGuard] },
      { path: 'other', component: OtherPage },
    ])] });
    const harness = await RouterTestingHarness.create('/edit');
    const router = TestBed.inject(Router);
    const changes = TestBed.inject(UnsavedChanges);
    const input = harness.routeNativeElement?.querySelector<HTMLInputElement>('[aria-label="Preis"]');
    if (!input) throw new Error('Price input missing');
    input.value = '12';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(changes.dirty).toBe(true);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    expect(await router.navigateByUrl('/other')).toBe(false);
    expect(router.url).toBe('/edit');
    expect(await router.navigateByUrl('/other')).toBe(true);
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(changes.dirty).toBe(false);
    confirm.mockRestore();
  });

  it('focuses the invalid field and requests beforeunload only while dirty', async () => {
    TestBed.configureTestingModule({ imports: [Editor] });
    const fixture = TestBed.createComponent(Editor);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const field = element.querySelector<HTMLInputElement>('[formcontrolname="name"]');
    if (!field) throw new Error('Name input missing');
    element.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await Promise.resolve();
    expect(document.activeElement).toBe(field);
    const clean = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
    field.value = 'Name';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    const dirty = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
    fixture.destroy();
  });
});
