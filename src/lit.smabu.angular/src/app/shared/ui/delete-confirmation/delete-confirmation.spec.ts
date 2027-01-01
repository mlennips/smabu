import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OverlayContainer } from '@angular/cdk/overlay';
import { MatDialog } from '@angular/material/dialog';
import { DeleteConfirmation } from './delete-confirmation';

@Component({
  imports: [DeleteConfirmation],
  template: `
    <form (submit)="submissions = submissions + 1">
      @if (open()) {
        <app-delete-confirmation [busy]="busy()" label="Katalog löschen bestätigen" cancelLabel="Abbrechen"
          (confirmed)="confirmations = confirmations + 1" (cancelled)="cancellations = cancellations + 1; open.set(false)">
          Soll der Katalog Test wirklich gelöscht werden?
        </app-delete-confirmation>
      }
    </form>
  `,
})
class ConfirmationHost {
  readonly open = signal(true);
  readonly busy = signal(false);
  confirmations = 0;
  cancellations = 0;
  submissions = 0;
}

describe('DeleteConfirmation', () => {
  it('renders a named dialog and confirms without submitting the form', () => {
    TestBed.configureTestingModule({ imports: [ConfirmationHost] });
    const fixture = TestBed.createComponent(ConfirmationHost);
    fixture.detectChanges();
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    const buttons = overlay.querySelectorAll<HTMLButtonElement>('button');
    expect(overlay.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Katalog löschen bestätigen');
    expect(overlay.querySelector('mat-dialog-content')?.textContent).toContain('Soll der Katalog Test wirklich gelöscht werden?');
    expect(buttons[0].textContent).toContain('Abbrechen');
    expect(buttons[1].textContent).toContain('Endgültig löschen');
    buttons[1].click();
    expect(fixture.componentInstance.confirmations).toBe(1);
    expect(fixture.componentInstance.cancellations).toBe(0);
    expect(fixture.componentInstance.submissions).toBe(0);
  });

  it('cancels on closing the dialog without confirming', async () => {
    TestBed.configureTestingModule({ imports: [ConfirmationHost] });
    const fixture = TestBed.createComponent(ConfirmationHost);
    fixture.detectChanges();
    TestBed.inject(OverlayContainer).getContainerElement().querySelector<HTMLButtonElement>('button')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.cancellations).toBe(1);
    expect(fixture.componentInstance.confirmations).toBe(0);
  });

  it('closes on Escape unless a deletion is in progress', () => {
    TestBed.configureTestingModule({ imports: [ConfirmationHost] });
    const fixture = TestBed.createComponent(ConfirmationHost);
    fixture.detectChanges();
    const dialog = TestBed.inject(OverlayContainer).getContainerElement().querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) throw new Error('Expected the confirmation dialog');
    fixture.componentInstance.busy.set(true);
    fixture.detectChanges();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    expect(fixture.componentInstance.cancellations).toBe(0);
    fixture.componentInstance.busy.set(false);
    fixture.detectChanges();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    expect(fixture.componentInstance.cancellations).toBe(1);
    expect(fixture.componentInstance.confirmations).toBe(0);
  });

  it('closes without emitting cancellation when the host is destroyed', () => {
    TestBed.configureTestingModule({ imports: [ConfirmationHost] });
    const fixture = TestBed.createComponent(ConfirmationHost);
    fixture.detectChanges();
    const dialog = TestBed.inject(MatDialog).openDialogs[0];
    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    expect(dialog.getState()).not.toBe(0);
    expect(fixture.componentInstance.cancellations).toBe(0);
  });

  it('disables actions and dismissal while busy and enables them afterwards', () => {
    TestBed.configureTestingModule({ imports: [ConfirmationHost] });
    const fixture = TestBed.createComponent(ConfirmationHost);
    fixture.componentInstance.busy.set(true);
    fixture.detectChanges();
    const buttons = TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll<HTMLButtonElement>('button');
    const dialog = TestBed.inject(MatDialog).openDialogs[0];
    expect(dialog.disableClose).toBe(true);
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);
    expect(buttons[1].textContent).toContain('Wird gelöscht');
    buttons[0].click();
    buttons[1].click();
    expect(fixture.componentInstance.confirmations).toBe(0);
    expect(fixture.componentInstance.cancellations).toBe(0);
    fixture.componentInstance.busy.set(false);
    fixture.detectChanges();
    expect(dialog.disableClose).toBe(false);
    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(false);
    buttons[1].click();
    expect(fixture.componentInstance.confirmations).toBe(1);
  });
});
