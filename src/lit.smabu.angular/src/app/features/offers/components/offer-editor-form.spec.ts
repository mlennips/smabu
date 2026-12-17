import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OfferDTO, SmabuOffersClient } from '../../../api/generated/smabu-api-client';
import { OfferEditorForm } from './offer-editor-form';

describe('OfferEditorForm', () => {
  const offerId = 'offer-1';
  let fixture: ComponentFixture<OfferEditorForm>;
  let client: {
    getByOfferId: ReturnType<typeof vi.fn>;
    putByOfferId: ReturnType<typeof vi.fn>;
    deleteByOfferId: ReturnType<typeof vi.fn>;
    deleteByOfferIdItemsByItemId: ReturnType<typeof vi.fn>;
    getByOfferIdReport: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  function setup(): OfferEditorForm {
    const offer = OfferDTO.fromJS({
      id: { value: offerId }, number: { value: 'A-123' }, displayName: 'A-123/TK/01.12.2026',
      createdAt: '2026-12-01T10:00:00Z', offerDate: '2026-12-01', expiresOn: '2026-12-31',
      customer: { name: 'Testkunde', corporateDesign: { shortName: 'T/K' } },
      amount: 125, currency: { isoCode: 'EUR' }, taxRate: { name: 'Umsatzsteuer', rate: 19, details: '19 Prozent' },
      items: [{ id: { value: 'item-1' }, offerId: { value: offerId }, position: 1, details: 'Beratung', quantity: { value: 2, unit: { shortName: 'Std.' } }, unitPrice: 62.5, totalPrice: 125 }],
    });
    client = {
      getByOfferId: vi.fn().mockReturnValue(of(offer)),
      putByOfferId: vi.fn().mockReturnValue(of(undefined)),
      deleteByOfferId: vi.fn().mockReturnValue(of(undefined)),
      deleteByOfferIdItemsByItemId: vi.fn().mockReturnValue(of(undefined)),
      getByOfferIdReport: vi.fn().mockReturnValue(throwError(() => new Error('PDF nicht verfügbar'))),
    };
    TestBed.configureTestingModule({
      imports: [OfferEditorForm],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ offerId }) } } },
        { provide: SmabuOffersClient, useValue: client },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(OfferEditorForm);
    return fixture.componentInstance;
  }

  it('loads the offer and its items into the shared layout', async () => {
    setup();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(client.getByOfferId).toHaveBeenCalledExactlyOnceWith(offerId, true);
    expect(element.querySelector('h1')?.textContent).toContain('A-123/TK/01.12.2026');
    expect(element.querySelector('table[aria-label="Angebotspositionen"]')).not.toBeNull();
    expect(element.textContent).toContain('Beratung');
    expect(element.textContent).toContain('125.00 EUR');
  });

  it('saves the edited expiry date and preserves the existing offer date and tax rate', async () => {
    const page = setup();
    await page.ngOnInit();
    page.form.controls.expiresOn.setValue('2027-01-15');
    page.form.markAsDirty();
    await page.save();

    expect(client.putByOfferId).toHaveBeenCalledOnce();
    expect(client.getByOfferId).toHaveBeenCalledOnce();
    const command = client.putByOfferId.mock.calls[0][1];
    expect(command.offerId.value).toBe(offerId);
    expect(command.toJSON().offerDate).toBe('2026-12-01');
    expect(command.toJSON().expiresOn).toBe('2027-01-15');
    expect(command.taxRate.rate).toBe(19);
    expect(page.form.pristine).toBe(true);
    expect(page.success()).toBe('Angebot wurde gespeichert.');
  });

  it('keeps unsaved changes after an API error and does not reload them away', async () => {
    const page = setup();
    await page.ngOnInit();
    page.form.controls.expiresOn.setValue('2027-01-15');
    page.form.markAsDirty();
    client.putByOfferId.mockReturnValue(throwError(() => new Error('Speichern fehlgeschlagen')));
    await page.save();
    expect(page.error()).toBe('Speichern fehlgeschlagen');
    expect(page.form.controls.expiresOn.value).toBe('2027-01-15');
    expect(page.form.dirty).toBe(true);
  });

  it('reports API delete failures and navigates only after a successful deletion', async () => {
    const page = setup();
    await page.ngOnInit();
    page.confirmingDelete.set(true);
    client.deleteByOfferId.mockReturnValue(throwError(() => new Error('Angebot ist referenziert')));
    await page.deleteOffer();
    expect(page.error()).toBe('Angebot ist referenziert');
    expect(router.navigate).not.toHaveBeenCalled();

    page.confirmingDelete.set(true);
    client.deleteByOfferId.mockReturnValue(of(undefined));
    await page.deleteOffer();
    expect(router.navigate).toHaveBeenCalledWith(['/offers']);
    expect(page.form.pristine).toBe(true);
  });

  it('blocks editing and deleting when the offer cannot be loaded', async () => {
    const page = setup();
    client.getByOfferId.mockReturnValue(throwError(() => new Error('Laden fehlgeschlagen')));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Laden fehlgeschlagen');
    page.confirmingDelete.set(true);
    await page.deleteOffer();
    expect(client.deleteByOfferId).not.toHaveBeenCalled();
  });

  it('prevents deleting a position while offer fields are dirty and refreshes after deletion', async () => {
    const page = setup();
    await page.ngOnInit();
    page.confirmingItemDelete.set('item-1');
    page.form.controls.expiresOn.setValue('2027-01-15');
    page.form.markAsDirty();
    await page.deleteItem();
    expect(client.deleteByOfferIdItemsByItemId).not.toHaveBeenCalled();

    page.form.markAsPristine();
    await page.deleteItem();
    expect(client.deleteByOfferIdItemsByItemId).toHaveBeenCalledExactlyOnceWith(offerId, 'item-1');
    expect(client.getByOfferId).toHaveBeenCalledTimes(2);
    expect(page.confirmingItemDelete()).toBeNull();
  });

  it('shows a PDF error instead of reporting a successful download', async () => {
    const page = setup();
    await page.ngOnInit();
    await page.downloadPdf();
    expect(client.getByOfferIdReport).toHaveBeenCalledOnce();
    expect(page.error()).toBe('PDF nicht verfügbar');
  });

  it('downloads the generated PDF using a safe customer-based filename', async () => {
    const page = setup();
    await page.ngOnInit();
    client.getByOfferIdReport.mockReturnValue(of({ data: new Blob(['pdf'], { type: 'application/pdf' }) }));
    const createDescriptor = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revokeDescriptor = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    const createObjectURL = vi.fn().mockReturnValue('blob:offer-report');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    let downloadedFile = '';
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadedFile = this.download;
    });
    try {
      await page.downloadPdf();
      await new Promise((resolve) => setTimeout(resolve, 1));
      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(downloadedFile).toBe('Angebot_A-123_T_K.pdf');
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:offer-report');
      expect(page.error()).toBeNull();
    } finally {
      click.mockRestore();
      if (createDescriptor) Object.defineProperty(URL, 'createObjectURL', createDescriptor);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revokeDescriptor) Object.defineProperty(URL, 'revokeObjectURL', revokeDescriptor);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });
});
