import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  AnnualFinancialStatementDTO, CustomerDTO, ListInvoicesDTO, OfferDTO, OrderDTO, PaymentDTO,
  SmabuCustomersClient, SmabuFinancialClient, SmabuInvoicesClient, SmabuOffersClient, SmabuOrdersClient, SmabuPaymentsClient,
} from '../../../api/generated/smabu-api-client';
import { CustomerListPage } from '../../../features/customers/pages/customer-list-page';
import { AnnualStatementListPage } from '../../../features/financials/pages/annual-statement-list-page';
import { InvoiceListPage } from '../../../features/invoices/pages/invoice-list-page';
import { OfferListPage } from '../../../features/offers/pages/offer-list-page';
import { OrderListPage } from '../../../features/orders/pages/order-list-page';
import { PaymentListPage } from '../../../features/payments/pages/payment-list-page';

describe('list pages', () => {
  const cases: { name: string; component: Type<unknown>; token: Type<unknown>; method: string; items: unknown[]; expected: string[] }[] = [
    {
      name: 'Kunden', component: CustomerListPage, token: SmabuCustomersClient, method: 'get', expected: ['K-1', 'K-2'],
      items: [CustomerDTO.fromJS({ id: { value: '1' }, number: { displayName: 'K-1' }, name: 'Alpha', corporateDesign: {}, mainAddress: { city: 'Berlin' } }), CustomerDTO.fromJS({ id: { value: '2' }, number: { displayName: 'K-2' }, name: 'Beta', corporateDesign: {}, mainAddress: { city: 'Bonn' } })],
    },
    {
      name: 'Angebote', component: OfferListPage, token: SmabuOffersClient, method: 'get', expected: ['A-1', 'A-2'],
      items: [OfferDTO.fromJS({ id: { value: '1' }, number: { value: 'A-1' }, customer: { name: 'Alpha' }, currency: { isoCode: 'EUR' }, amount: 10 }), OfferDTO.fromJS({ id: { value: '2' }, number: { value: 'A-2' }, customer: { name: 'Beta' }, currency: { isoCode: 'EUR' }, amount: 20 })],
    },
    {
      name: 'Aufträge', component: OrderListPage, token: SmabuOrdersClient, method: 'get', expected: ['Alpha', 'Beta'],
      items: [OrderDTO.fromJS({ id: { value: '1' }, number: { value: '1' }, name: 'Alpha', customer: { name: 'Kunde' }, bunchKey: 'projekt-a' }), OrderDTO.fromJS({ id: { value: '2' }, number: { value: '2' }, name: 'Beta', customer: { name: 'Kunde' }, bunchKey: 'projekt-b' })],
    },
    {
      name: 'Rechnungen', component: InvoiceListPage, token: SmabuInvoicesClient, method: 'get', expected: ['R-1', 'R-2'],
      items: [ListInvoicesDTO.fromJS({ id: { value: '1' }, number: { value: 'R-1' }, customer: { name: 'Alpha' }, amount: 10, currency: { isoCode: 'EUR' }, isPaid: false }), ListInvoicesDTO.fromJS({ id: { value: '2' }, number: { value: 'R-2' }, customer: { name: 'Beta' }, amount: 20, currency: { isoCode: 'EUR' }, releasedAt: '2026-01-01' })],
    },
    {
      name: 'Zahlungen', component: PaymentListPage, token: SmabuPaymentsClient, method: 'get', expected: ['P-1', 'P-2'],
      items: [PaymentDTO.fromJS({ id: { value: '1' }, number: { value: 1, displayName: 'P-1' }, direction: { value: 'Incoming' }, status: { value: 'Paid' }, payer: 'Alpha', amountDue: 10, currency: { isoCode: 'EUR' } }), PaymentDTO.fromJS({ id: { value: '2' }, number: { value: 2, displayName: 'P-2' }, direction: { value: 'Outgoing' }, status: { value: 'Pending' }, payee: 'Beta', amountDue: 20, currency: { isoCode: 'EUR' } })],
    },
    {
      name: 'Jahresabschlüsse', component: AnnualStatementListPage, token: SmabuFinancialClient, method: 'getAnnualstatements', expected: ['2025', '2026'],
      items: [AnnualFinancialStatementDTO.fromJS({ id: { value: '1' }, fiscalYear: 2025, status: { value: 'Completed' }, totalIncome: 10, totalExpenditure: 0, netIncome: 10, currency: { isoCode: 'EUR' } }), AnnualFinancialStatementDTO.fromJS({ id: { value: '2' }, fiscalYear: 2026, status: { value: 'Open' }, totalIncome: 20, totalExpenditure: 0, netIncome: 20, currency: { isoCode: 'EUR' } })],
    },
  ];

  it.each(cases)('shows all $name without search and updates the table on refresh', async ({ component, token, method, items, expected }) => {
    const get = vi.fn().mockReturnValue(of([...items]));
    TestBed.configureTestingModule({ imports: [component], providers: [provideRouter([]), { provide: token, useValue: { [method]: get } }] });
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('input[type="search"]')).toBeNull();
    expect(element.querySelectorAll('tbody tr')).toHaveLength(2);
    for (const value of expected) expect(element.querySelector('tbody')?.textContent).toContain(value);
    expect(element.querySelector('.smabu-list-scroll')?.getAttribute('tabindex')).toBe('0');
    expect(get).toHaveBeenCalledOnce();

    get.mockReturnValue(of([items[0]]));
    const refresh = element.querySelector<HTMLButtonElement>('button[aria-label="Aktualisieren"]');
    expect(refresh).not.toBeNull();
    refresh?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(element.querySelector('tbody')?.textContent).toContain(expected[0]);
    expect(element.querySelector('tbody')?.textContent).not.toContain(expected[1]);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('keeps more than 20 customers available without pagination', async () => {
    const customers = Array.from({ length: 25 }, (_, index) => CustomerDTO.fromJS({
      id: { value: `${index}` }, number: { displayName: `K-${index}` }, name: `Kunde ${index}`,
      corporateDesign: {}, mainAddress: { city: 'Berlin' },
    }));
    TestBed.configureTestingModule({ imports: [CustomerListPage], providers: [provideRouter([]), { provide: SmabuCustomersClient, useValue: { get: () => of(customers) } }] });
    const fixture = TestBed.createComponent(CustomerListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('tbody tr')).toHaveLength(25);
    expect(element.querySelector('mat-paginator')).toBeNull();
    expect(element.querySelector('.smabu-list-scroll')).not.toBeNull();
  });
});
