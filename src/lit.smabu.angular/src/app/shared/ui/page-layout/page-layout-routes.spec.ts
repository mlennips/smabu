import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from '../../../app.routes';
import {
  CatalogDTO,
  CatalogGroupDTO,
  CatalogItemDTO,
  CustomerDTO,
  GetInvoiceDTO,
  OfferDTO,
  SmabuCatalogsClient,
  SmabuCommonClient,
  SmabuCustomersClient,
  SmabuInvoicesClient,
  SmabuOffersClient,
  SmabuPaymentsClient,
} from '../../../api/generated/smabu-api-client';

describe('PageLayout route integration', () => {
  it.each([
    ['/dashboard', 'Willkommen bei smabu'],
    ['/project-info', 'Projektinfo'],
    ['/login', 'Anmeldung'],
    ['/customers', 'Kunden'],
    ['/customers/new', 'Kunden anlegen'],
    ['/customers/customer-1', 'Testkunde'],
    ['/catalogs', 'Katalog'],
    ['/catalogs/catalog-1/groups/new', 'Gruppe anlegen'],
    ['/catalogs/catalog-1/groups/group-1', 'Testgruppe'],
    ['/catalogs/catalog-1/groups/group-1/items/new', 'Artikel anlegen'],
    ['/catalogs/catalog-1/items/item-1', 'Testartikel'],
    ['/offers', 'Angebote'],
    ['/offers/new', 'Angebot anlegen'],
    ['/offers/offer-1/items/new', 'Position anlegen'],
    ['/offers/offer-1/items/item-1', 'Position 1'],
    ['/offers/offer-1', 'Angebot bearbeiten'],
    ['/invoices/invoice-1/items/new', 'Position anlegen'],
    ['/payments', 'Zahlungen'],
    ['/payments/new', 'Zahlung anlegen'],
  ])('uses exactly one shared layout on %s', async (url, title) => {
    const customer = CustomerDTO.fromJS({
      id: { value: 'customer-1' },
      name: 'Testkunde',
      displayName: 'Testkunde',
    });
    const catalog = CatalogDTO.fromJS({ id: { value: 'catalog-1' }, name: 'Katalog', groups: [] });
    const group = CatalogGroupDTO.fromJS({
      id: { value: 'group-1' },
      name: 'Testgruppe',
      items: [],
    });
    const item = CatalogItemDTO.fromJS({
      id: { value: 'item-1' },
      catalogGroupId: { value: 'group-1' },
      groupName: 'Testgruppe',
      name: 'Testartikel',
      displayName: 'Testartikel',
      unit: { value: 'hour' },
      prices: [],
      customerPrices: [],
    });
    TestBed.configureTestingModule({
      providers: [
        // These tests verify rendering; authentication is tested separately.
        provideRouter(
          routes.map((route) => (route.canActivate ? { ...route, canActivate: [] } : route)),
        ),
        {
          provide: SmabuCustomersClient,
          useValue: { get: () => of([customer]), getByCustomerId: () => of(customer) },
        },
        {
          provide: SmabuCommonClient,
          useValue: {
            getEnums: () => of({ paymentMethods: [], paymentConditions: [], units: [] }),
          },
        },
        {
          provide: SmabuCatalogsClient,
          useValue: {
            getDefault: () => of(catalog),
            getByCatalogIdGroupsByCatalogGroupId: () => of(group),
            getByCatalogIdItemsByCatalogItemId: () => of(item),
          },
        },
        {
          provide: SmabuInvoicesClient,
          useValue: { get: () => of([]), getByInvoiceId: () => of(GetInvoiceDTO.fromJS({ id: { value: 'invoice-1' }, displayName: 'Rechnung 1', items: [] })) },
        },
        {
          provide: SmabuPaymentsClient,
          useValue: { get: () => of([]), post: () => of({ value: 'payment-1' }) },
        },
        {
          provide: SmabuOffersClient,
          useValue: {
            get: () => of([]),
            getByOfferId: () => of(OfferDTO.fromJS({
              id: { value: 'offer-1' }, number: { value: '123' }, customer: { name: 'Testkunde', corporateDesign: { shortName: 'TK' } },
              offerDate: '2026-12-01', expiresOn: '2026-12-31', amount: 0, currency: { isoCode: 'EUR' },
              taxRate: { rate: 19, details: 'Umsatzsteuer' }, items: [{
                id: { value: 'item-1' }, offerId: { value: 'offer-1' }, position: 1, details: 'Leistung',
                quantity: { value: 1, unit: { value: 'hour', name: 'Stunde', shortName: 'Std.' } }, unitPrice: 100, totalPrice: 100,
              }],
            })),
          },
        },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const element = harness.routeNativeElement;
    expect(element?.querySelectorAll('app-page-layout').length).toBe(1);
    expect(element?.querySelectorAll('h1').length).toBe(1);
    expect(element?.querySelector('h1')?.textContent).toBe(title);
    expect(element?.querySelector('app-page-layout header')).not.toBeNull();
    expect(element?.querySelector('app-page-layout footer')).not.toBeNull();
    expect(element?.querySelector('[role="alert"]')).toBeNull();
    if (url.startsWith('/catalogs/') && url.includes('/items/')) {
      const links = Array.from(element?.querySelectorAll('nav[aria-label="Brotkrumennavigation"] a') ?? [], (link) => link.getAttribute('href'));
      expect(links).toEqual(['/catalogs', '/catalogs/catalog-1/groups/group-1']);
    }
    if (url.startsWith('/offers/offer-1/items/')) {
      const links = Array.from(element?.querySelectorAll('nav[aria-label="Brotkrumennavigation"] a') ?? [], (link) => link.getAttribute('href'));
      expect(links).toEqual(['/offers', '/offers/offer-1']);
      expect(element?.querySelector('.header-actions a')).toBeNull();
      expect(element?.querySelector('.footer-actions a')?.getAttribute('href')).toBe('/offers/offer-1');
    }
    if (url.startsWith('/invoices/invoice-1/items/')) {
      const links = Array.from(element?.querySelectorAll('nav[aria-label="Brotkrumennavigation"] a') ?? [], (link) => link.getAttribute('href'));
      expect(links).toEqual(['/invoices', '/invoices/invoice-1']);
      expect(element?.querySelector('.header-actions a')).toBeNull();
      expect(element?.querySelector('.footer-actions a')?.getAttribute('href')).toBe('/invoices/invoice-1');
    }
  });
});
