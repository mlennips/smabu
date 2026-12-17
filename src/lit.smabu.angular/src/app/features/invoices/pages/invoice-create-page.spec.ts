import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { CustomerDTO, InvoiceId, SmabuCustomersClient, SmabuInvoicesClient } from '../../../api/generated/smabu-api-client';
import { InvoiceCreatePage } from './invoice-create-page';

describe('InvoiceCreatePage', () => {
  let fixture: ComponentFixture<InvoiceCreatePage>;
  let customersClient: { get: ReturnType<typeof vi.fn> };
  let invoicesClient: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  function setup(): InvoiceCreatePage {
    customersClient = { get: vi.fn().mockReturnValue(of([CustomerDTO.fromJS({ id: { value: 'customer-1' }, name: 'Testkunde' })])) };
    invoicesClient = { get: vi.fn().mockReturnValue(of([])), post: vi.fn().mockReturnValue(of(InvoiceId.fromJS({ value: 'invoice-1' }))) };
    TestBed.configureTestingModule({
      imports: [InvoiceCreatePage],
      providers: [
        provideRouter([]),
        { provide: SmabuCustomersClient, useValue: customersClient },
        { provide: SmabuInvoicesClient, useValue: invoicesClient },
      ],
    });
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(InvoiceCreatePage);
    return fixture.componentInstance;
  }

  it('creates an invoice for the selected customer in EUR', async () => {
    const page = setup();
    await page.ngOnInit();
    page.form.controls.customerId.setValue('customer-1');
    page.form.markAsDirty();
    await page.save();

    expect(invoicesClient.post).toHaveBeenCalledOnce();
    const command = invoicesClient.post.mock.calls[0][0];
    expect(command.customerId.value).toBe('customer-1');
    expect(command.currency.isoCode).toBe('EUR');
    expect(command.offerId).toBeUndefined();
    expect(command.invoiceId.value).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('rejects an unknown customer', async () => {
    const page = setup();
    await page.ngOnInit();
    page.form.controls.customerId.setValue('unknown');
    await page.save();
    expect(invoicesClient.post).not.toHaveBeenCalled();
    expect(page.error()).toContain('gültigen Kunden');
  });
});
