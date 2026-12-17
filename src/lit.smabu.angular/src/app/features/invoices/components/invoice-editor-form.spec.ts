import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { EnumsResponse, GetInvoiceDTO, SmabuCommonClient, SmabuInvoicesClient } from '../../../api/generated/smabu-api-client';
import { InvoiceEditorForm } from './invoice-editor-form';

describe('InvoiceEditorForm', () => {
  it('warns about a possibly saved release and payment when the request fails', async () => {
    const invoices = {
      getByInvoiceId: vi.fn().mockReturnValue(of(GetInvoiceDTO.fromJS({
        id: { value: 'invoice-1' }, isReleased: false,
      }))),
      putByInvoiceIdRelease: vi.fn().mockReturnValue(throwError(() => new Error('Serverfehler'))),
    };
    TestBed.configureTestingModule({
      imports: [InvoiceEditorForm],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ invoiceId: 'invoice-1' }) } } },
        { provide: SmabuInvoicesClient, useValue: invoices },
        { provide: SmabuCommonClient, useValue: { getEnums: () => of(EnumsResponse.fromJS({ paymentConditions: [] })) } },
      ],
    });
    const page = TestBed.createComponent(InvoiceEditorForm).componentInstance;
    await page.ngOnInit();
    await page.toggleRelease();

    expect(invoices.putByInvoiceIdRelease).toHaveBeenCalledOnce();
    expect(page.error()).toContain('Serverfehler');
    expect(page.error()).toContain('bereits geändert');
    expect(page.error()).toContain('Zahlung');
    expect(page.loading()).toBe(false);
  });
});
