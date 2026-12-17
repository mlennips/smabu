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
import { ListFilter } from './list-filter';

describe('list search', () => {
  it('filters without mutating data and ignores case and surrounding whitespace', () => {
    const filter = new ListFilter();
    const items = [{ name: 'Äpfel' }, { name: 'Birnen' }, { name: 'KÄSE' }];
    expect(filter.transform(items, '  Ä  ', (item) => [item.name])).toEqual([items[0], items[2]]);
    expect(filter.transform(items, ' ', (item) => [item.name])).toBe(items);
    expect(items.map((item) => item.name)).toEqual(['Äpfel', 'Birnen', 'KÄSE']);
  });

  const cases: { name: string; component: Type<unknown>; token: Type<unknown>; method: string; items: unknown[]; term: string; expected: string }[] = [
    {
      name: 'Kunden', component: CustomerListPage, token: SmabuCustomersClient, method: 'get', term: 'berlin', expected: 'K-1',
      items: [CustomerDTO.fromJS({ id: { value: '1' }, number: { displayName: 'K-1' }, name: 'Alpha', corporateDesign: {}, mainAddress: { city: 'Berlin' } }), CustomerDTO.fromJS({ id: { value: '2' }, number: { displayName: 'K-2' }, name: 'Beta', corporateDesign: {}, mainAddress: { city: 'Bonn' } })],
    },
    {
      name: 'Angebote', component: OfferListPage, token: SmabuOffersClient, method: 'get', term: 'alpha', expected: 'A-1',
      items: [OfferDTO.fromJS({ id: { value: '1' }, number: { value: 'A-1' }, customer: { name: 'Alpha' }, currency: { isoCode: 'EUR' }, amount: 10 }), OfferDTO.fromJS({ id: { value: '2' }, number: { value: 'A-2' }, customer: { name: 'Beta' }, currency: { isoCode: 'EUR' }, amount: 20 })],
    },
    {
      name: 'Aufträge', component: OrderListPage, token: SmabuOrdersClient, method: 'get', term: 'projekt-a', expected: '1',
      items: [OrderDTO.fromJS({ id: { value: '1' }, number: { value: '1' }, name: 'Alpha', customer: { name: 'Kunde' }, bunchKey: 'projekt-a' }), OrderDTO.fromJS({ id: { value: '2' }, number: { value: '2' }, name: 'Beta', customer: { name: 'Kunde' }, bunchKey: 'projekt-b' })],
    },
    {
      name: 'Rechnungen', component: InvoiceListPage, token: SmabuInvoicesClient, method: 'get', term: 'entwurf', expected: 'R-1',
      items: [ListInvoicesDTO.fromJS({ id: { value: '1' }, number: { value: 'R-1' }, customer: { name: 'Alpha' }, amount: 10, currency: { isoCode: 'EUR' }, isPaid: false }), ListInvoicesDTO.fromJS({ id: { value: '2' }, number: { value: 'R-2' }, customer: { name: 'Beta' }, amount: 20, currency: { isoCode: 'EUR' }, releasedAt: '2026-01-01' })],
    },
    {
      name: 'Zahlungen', component: PaymentListPage, token: SmabuPaymentsClient, method: 'get', term: 'eingehend', expected: 'P-1',
      items: [PaymentDTO.fromJS({ id: { value: '1' }, number: { value: 1, displayName: 'P-1' }, direction: { value: 'Incoming' }, status: { value: 'Paid' }, payer: 'Alpha', amountDue: 10, currency: { isoCode: 'EUR' } }), PaymentDTO.fromJS({ id: { value: '2' }, number: { value: 2, displayName: 'P-2' }, direction: { value: 'Outgoing' }, status: { value: 'Pending' }, payee: 'Beta', amountDue: 20, currency: { isoCode: 'EUR' } })],
    },
    {
      name: 'Jahresabschlüsse', component: AnnualStatementListPage, token: SmabuFinancialClient, method: 'getAnnualstatements', term: 'abgeschlossen', expected: '2025',
      items: [AnnualFinancialStatementDTO.fromJS({ id: { value: '1' }, fiscalYear: 2025, status: { value: 'Completed' }, totalIncome: 10, totalExpenditure: 0, netIncome: 10, currency: { isoCode: 'EUR' } }), AnnualFinancialStatementDTO.fromJS({ id: { value: '2' }, fiscalYear: 2026, status: { value: 'Open' }, totalIncome: 20, totalExpenditure: 0, netIncome: 20, currency: { isoCode: 'EUR' } })],
    },
  ];

  it.each(cases)('filters $name client-side, announces no matches and restores rows', async ({ component, token, method, items, term, expected }) => {
    const get = vi.fn().mockReturnValue(of(items));
    TestBed.configureTestingModule({ imports: [component], providers: [provideRouter([]), { provide: token, useValue: { [method]: get } }] });
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Suchfeld fehlt');
    const setSearch = (value: string) => { search.value = value; search.dispatchEvent(new Event('input', { bubbles: true })); fixture.detectChanges(); };
    expect(element.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(element.querySelector('.smabu-list-scroll')?.getAttribute('tabindex')).toBe('0');
    setSearch(`  ${term.toUpperCase()}  `);
    expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(element.querySelector('tbody tr')?.textContent).toContain(expected);
    setSearch('keintreffer123');
    expect(element.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Keine passenden Einträge');
    setSearch('');
    expect(element.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(get).toHaveBeenCalledOnce();
    setSearch(term);
    get.mockReturnValue(of([...items]));
    element.querySelector<HTMLButtonElement>('button[aria-label="Aktualisieren"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector<HTMLInputElement>('input[type="search"]')?.value).toBe(term);
    expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(element.querySelector('tbody tr')?.textContent).toContain(expected);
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
