import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import {
  CreatePaymentCommand, EnumsResponse, PaymentId, SmabuCommonClient, SmabuCustomersClient,
  SmabuInvoicesClient, SmabuPaymentsClient,
} from '../../../api/generated/smabu-api-client';
import { PaymentCreatePage } from './payment-create-page';

@Component({ template: '' })
class PaymentDestinationPage {}

describe('PaymentCreatePage', () => {
  it('creates an outgoing payment and opens the returned payment', async () => {
    const paymentsClient = { post: vi.fn().mockReturnValue(of(PaymentId.fromJS({ value: 'payment-1' })))};
    TestBed.configureTestingModule({
      imports: [PaymentCreatePage],
      providers: [
        provideRouter([{ path: 'payments/:paymentId', component: PaymentDestinationPage }]),
        { provide: SmabuCustomersClient, useValue: { get: () => of([]) } },
        { provide: SmabuInvoicesClient, useValue: { get: () => of([]) } },
        { provide: SmabuCommonClient, useValue: { getEnums: () => of(EnumsResponse.fromJS({
          paymentMethods: [{ value: 'BankTransfer', name: 'Überweisung' }], paymentConditions: [],
        })) } },
        { provide: SmabuPaymentsClient, useValue: paymentsClient },
      ],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(PaymentCreatePage);
    fixture.detectChanges();
    await fixture.whenStable();
    const page = fixture.componentInstance;
    await page.loadData();
    fixture.detectChanges();

    page.form.setValue({
      direction: 'Outgoing', customerId: '', invoiceId: '', payer: '', payee: 'Lieferant',
      referenceNr: 'RE-2026-1', referenceDate: '2026-12-17', amountDue: 450,
      dueDate: '2026-12-31', paymentMethod: 'BankTransfer', paymentCondition: '', details: 'Testzahlung', markAsPaid: false,
    });
    await page.save();

    expect(paymentsClient.post).toHaveBeenCalledOnce();
    const command = paymentsClient.post.mock.calls[0][0] as CreatePaymentCommand;
    expect(command.direction.value).toBe('Outgoing');
    expect(command.payee).toBe('Lieferant');
    expect(command.amountDue).toBe(450);
    expect(page.created()).toBe(true);
    expect(router.url).toBe('/payments/payment-1');
  });
});
