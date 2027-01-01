import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ListInvoicesDTO, SmabuInvoicesClient } from '../../../api/generated/smabu-api-client';
import { InvoiceListPage } from './invoice-list-page';

describe('InvoiceListPage', () => {
  it('loads invoices and exposes them to the template', async () => {
    const client = { get: vi.fn().mockReturnValue(of([ListInvoicesDTO.fromJS({
      id: { value: 'invoice-1' }, number: { value: '2026-001' }, displayName: 'RE 2026-001',
      customer: { id: { value: 'customer-1' }, name: 'Testkunde' }, amount: 125.5,
      currency: { isoCode: 'EUR' }, isPaid: false,
    })])) };
    TestBed.configureTestingModule({
      imports: [InvoiceListPage],
      providers: [provideRouter([]), { provide: SmabuInvoicesClient, useValue: client }],
    });
    const fixture: ComponentFixture<InvoiceListPage> = TestBed.createComponent(InvoiceListPage);
    await fixture.componentInstance.ngOnInit();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(client.get).toHaveBeenCalled();
    expect(fixture.componentInstance.invoices()[0].number?.value).toBe('2026-001');
    expect(fixture.nativeElement.textContent).toContain('Testkunde');
  });
});
