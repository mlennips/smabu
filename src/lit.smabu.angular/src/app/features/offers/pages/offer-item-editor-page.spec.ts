import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import {
  CatalogItemDTO,
  OfferDTO,
  OfferItemId,
  SmabuCommonClient,
  SmabuOffersClient,
  Unit,
} from '../../../api/generated/smabu-api-client';
import { OfferItemEditorPage } from './offer-item-editor-page';

describe('OfferItemEditorPage', () => {
  const offerId = 'offer-1';
  const itemId = 'item-1';
  let page: OfferItemEditorPage;
  let fixture: ComponentFixture<OfferItemEditorPage>;
  let offers: {
    getByOfferId: ReturnType<typeof vi.fn>;
    postByOfferIdItems: ReturnType<typeof vi.fn>;
    putByOfferIdItemsByItemId: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  function setup(edit = false): void {
    const offer = OfferDTO.fromJS({
      id: { value: offerId }, number: { value: 'A-123' }, displayName: 'A-123/TK',
      offerDate: '2026-12-01', expiresOn: '2026-12-31', amount: 0,
      customer: { id: { value: 'customer-1' }, name: 'Testkunde' }, currency: { isoCode: 'EUR' },
      taxRate: { rate: 19, details: '19 Prozent' },
      items: [{
        id: { value: itemId }, offerId: { value: offerId }, position: 1, details: 'Bestehende Leistung',
        quantity: { value: 2, unit: { value: 'hour', name: 'Stunde', shortName: 'Std.' } },
        unitPrice: 75, totalPrice: 150, catalogItemId: { value: 'catalog-item-1' },
      }],
    });
    offers = {
      getByOfferId: vi.fn().mockReturnValue(of(offer)),
      postByOfferIdItems: vi.fn().mockReturnValue(of(new OfferItemId({ value: 'new-item' }))),
      putByOfferIdItemsByItemId: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [OfferItemEditorPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ offerId, ...(edit ? { itemId } : {}) }) } } },
        { provide: SmabuOffersClient, useValue: offers },
        { provide: SmabuCommonClient, useValue: { getEnums: vi.fn().mockReturnValue(of({ units: [Unit.fromJS({ value: 'hour', name: 'Stunde', shortName: 'Std.' })] })) } },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(OfferItemEditorPage);
    page = fixture.componentInstance;
  }

  it('retains retry and list navigation when the initial load fails', async () => {
    setup();
    offers.getByOfferId.mockReturnValue(throwError(() => new Error('Angebot fehlt')));
    fixture.detectChanges();
    await page.ngOnInit();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Angebot fehlt');
    expect(element.querySelector('.header-actions button')?.textContent).toContain('Erneut laden');
    expect(element.querySelector('nav[aria-label="Brotkrumennavigation"] a')?.getAttribute('href')).toBe('/offers');
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(true);
  });

  it('creates an offer item and retains catalog-derived details, price and unit', async () => {
    setup();
    await page.ngOnInit();
    page.selectCatalogItem(CatalogItemDTO.fromJS({ id: { value: 'catalog-item-1' } }));
    page.applyDetails('BERATUNG: Projektbegleitung');
    page.applyPrice(80);
    page.applyUnit(Unit.fromJS({ value: 'hour' }));
    page.form.controls.quantity.setValue(2.5);
    await page.save();

    expect(offers.postByOfferIdItems).toHaveBeenCalledOnce();
    const command = offers.postByOfferIdItems.mock.calls[0][1];
    expect(command.offerId.value).toBe(offerId);
    expect(command.offerItemId.value).toMatch(/^[0-9a-f-]{36}$/i);
    expect(command.details).toBe('BERATUNG: Projektbegleitung');
    expect(command.quantity.value).toBe(2.5);
    expect(command.quantity.unit.value).toBe('hour');
    expect(command.unitPrice).toBe(80);
    expect(command.catalogItemId?.value).toBe('catalog-item-1');
    expect(router.navigate).toHaveBeenCalledWith(['/offers', offerId]);
  });

  it('loads an existing item and updates its values and catalog association', async () => {
    setup(true);
    await page.ngOnInit();
    expect(page.item()?.details).toBe('Bestehende Leistung');
    expect(page.selectedCatalogItemId()).toBe('catalog-item-1');
    page.form.controls.details.setValue('Geänderte Leistung');
    page.form.controls.quantity.setValue(3);
    page.form.markAsDirty();
    await page.save();

    expect(offers.putByOfferIdItemsByItemId).toHaveBeenCalledOnce();
    const command = offers.putByOfferIdItemsByItemId.mock.calls[0][2];
    expect(command.offerItemId.value).toBe(itemId);
    expect(command.offerId.value).toBe(offerId);
    expect(command.details).toBe('Geänderte Leistung');
    expect(command.quantity.value).toBe(3);
    expect(command.catalogItemId?.value).toBe('catalog-item-1');
    expect(page.form.pristine).toBe(true);
  });

  it('does not send invalid data or an unknown unit', async () => {
    setup();
    await page.ngOnInit();
    page.form.controls.details.setValue('Beschreibung');
    page.form.controls.quantity.setValue(1);
    page.form.controls.unitPrice.setValue(10);
    page.form.controls.unit.setValue('unknown');
    await page.save();
    expect(page.error()).toContain('gültige Einheit');
    expect(offers.postByOfferIdItems).not.toHaveBeenCalled();
  });

  it('retains user data and surfaces update failures', async () => {
    setup(true);
    await page.ngOnInit();
    page.form.controls.details.setValue('Noch nicht gespeichert');
    page.form.markAsDirty();
    offers.putByOfferIdItemsByItemId.mockReturnValue(throwError(() => new Error('Speichern fehlgeschlagen')));
    await page.save();
    expect(page.error()).toBe('Speichern fehlgeschlagen');
    expect(page.form.controls.details.value).toBe('Noch nicht gespeichert');
    expect(page.form.dirty).toBe(true);
  });
});
