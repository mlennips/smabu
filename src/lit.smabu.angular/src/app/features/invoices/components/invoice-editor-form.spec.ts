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

  it('explains why editing a released invoice is disabled', async () => {
    const invoice = GetInvoiceDTO.fromJS({
      id: { value: 'invoice-1' }, isReleased: true,
      items: [{ id: { value: 'item-1' }, position: 1, details: 'Leistung', quantity: { value: 1, unit: { shortName: 'h' } }, unitPrice: 10, totalPrice: 10 }],
    });
    TestBed.configureTestingModule({
      imports: [InvoiceEditorForm],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ invoiceId: 'invoice-1' }) } } },
        { provide: SmabuInvoicesClient, useValue: { getByInvoiceId: () => of(invoice) } },
        { provide: SmabuCommonClient, useValue: { getEnums: () => of(EnumsResponse.fromJS({ paymentConditions: [] })) } },
      ],
    });
    const fixture = TestBed.createComponent(InvoiceEditorForm);
    fixture.detectChanges();
    await fixture.componentInstance.loadInvoice();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Freigegeben, Bearbeitung gesperrt');
    expect(element.querySelector<HTMLAnchorElement>('a[href$="/items/new"]')?.getAttribute('aria-disabled')).toBe('true');
    expect(element.querySelector<HTMLAnchorElement>('a[href$="/items/item-1"]')?.getAttribute('aria-disabled')).toBe('true');
    expect(element.querySelector<HTMLInputElement>('input[formControlName="performanceFrom"]')?.disabled).toBe(true);
    expect(element.querySelector<HTMLButtonElement>('.footer-actions button[type="submit"]')?.disabled).toBe(true);
    expect(element.querySelector<HTMLButtonElement>('.footer-start button')?.disabled).toBe(true);
    expect(element.querySelector('.footer-start button .material-icons-outlined')?.textContent).toBe('delete');
    expect(element.querySelector('.footer-start button')?.textContent).toContain('Löschen');
    expect(element.querySelector('.footer-actions a .material-icons-outlined')?.textContent).toBe('arrow_back');
    expect(element.querySelector('.footer-actions button .material-icons-outlined')?.textContent).toBe('save');
    expect(element.querySelector('a[href$="/items/new"]')?.getAttribute('aria-label')).toBe('Position hinzufügen');
    invoice.isReleased = false;
    await fixture.componentInstance.loadInvoice();
    fixture.detectChanges();
    expect(element.querySelector<HTMLInputElement>('input[formControlName="performanceFrom"]')?.disabled).toBe(false);
    expect(element.querySelector<HTMLAnchorElement>('a[href$="/items/new"]')?.getAttribute('aria-disabled')).not.toBe('true');
  });
});
