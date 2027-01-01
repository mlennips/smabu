import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  CompletePaymentCommand, EnumsResponse, PaymentDTO, SmabuCommonClient, SmabuPaymentsClient,
} from '../../../api/generated/smabu-api-client';
import { PaymentDetailPage } from './payment-detail-page';

describe('PaymentDetailPage', () => {
  it('completes a pending payment with the entered amount', async () => {
    const payment = PaymentDTO.fromJS({
      id: { value: 'payment-1' }, number: { value: 12, displayName: 'P-12' },
      direction: { value: 'Outgoing' }, status: { value: 'Pending' }, payer: '', payee: 'Lieferant',
      referenceNr: 'RE-1', amountDue: 450, amountPaid: 0, paymentMethod: { value: 'BankTransfer', name: 'Überweisung' },
      paymentCondition: { name: 'Standard', terms: [] },
    });
    const paymentsClient = {
      getByPaymentId: vi.fn().mockReturnValue(of(payment)),
      putByPaymentIdComplete: vi.fn().mockReturnValue(of(undefined)),
      putByPaymentId: vi.fn().mockReturnValue(of(undefined)),
      deleteByPaymentId: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [PaymentDetailPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ paymentId: 'payment-1' }) } } },
        { provide: SmabuPaymentsClient, useValue: paymentsClient },
        { provide: SmabuCommonClient, useValue: { getEnums: () => of(EnumsResponse.fromJS({
          paymentMethods: [{ value: 'BankTransfer', name: 'Überweisung' }], paymentConditions: [{ name: 'Standard', terms: [] }],
        })) } },
      ],
    });
    const fixture = TestBed.createComponent(PaymentDetailPage);
    fixture.detectChanges();
    await fixture.whenStable();
    const page = fixture.componentInstance;
    await page.loadPayment();
    fixture.detectChanges();

    page.form.controls.amountPaid.setValue(450);
    page.form.controls.paidAt.setValue('2026-12-17');
    await page.complete();

    expect(paymentsClient.putByPaymentIdComplete).toHaveBeenCalledOnce();
    const command = paymentsClient.putByPaymentIdComplete.mock.calls[0][1] as CompletePaymentCommand;
    expect(command.paymentId.value).toBe('payment-1');
    expect(command.amount).toBe(450);
    expect(command.toJSON().paidAt).toBe('2026-12-17T00:00:00.000Z');
  });
});
