import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PaymentDTO, SmabuPaymentsClient } from '../../../api/generated/smabu-api-client';
import { PaymentListPage } from './payment-list-page';

describe('PaymentListPage', () => {
  it('renders payments returned by the API', async () => {
    const client = { get: vi.fn().mockReturnValue(of([PaymentDTO.fromJS({
      id: { value: 'payment-1' }, number: { value: 12, displayName: 'P-12' },
      direction: { value: 'Incoming' }, status: { value: 'Pending' }, payer: 'Testkunde', payee: '',
      dueDate: '2026-12-31T00:00:00Z', amountDue: 125.5, currency: { isoCode: 'EUR' },
    })])) };
    TestBed.configureTestingModule({
      imports: [PaymentListPage],
      providers: [provideRouter([]), { provide: SmabuPaymentsClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(PaymentListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('table')?.getAttribute('aria-label')).toBe('Zahlungen');
    expect(element.textContent).toContain('P-12');
    expect(element.textContent).toContain('Eingehend');
    expect(element.textContent).toContain('Ausstehend');
    expect(element.textContent).toContain('125.50 EUR');
  });

  it('shows an error and allows retrying', async () => {
    const client = { get: vi.fn().mockReturnValueOnce(throwError(() => new Error('Netzwerkfehler'))).mockReturnValueOnce(of([])) };
    TestBed.configureTestingModule({
      imports: [PaymentListPage],
      providers: [provideRouter([]), { provide: SmabuPaymentsClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(PaymentListPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Netzwerkfehler');
    await page.loadPayments();
    fixture.detectChanges();
    expect(page.error()).toBeNull();
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
