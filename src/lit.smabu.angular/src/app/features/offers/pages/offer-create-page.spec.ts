import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { CustomerDTO, OfferId, SmabuCustomersClient, SmabuOffersClient } from '../../../api/generated/smabu-api-client';
import { OfferCreatePage } from './offer-create-page';

describe('OfferCreatePage', () => {
  let fixture: ComponentFixture<OfferCreatePage>;
  let customers: { get: ReturnType<typeof vi.fn> };
  let offers: { post: ReturnType<typeof vi.fn> };
  let router: Router;

  function setup(): OfferCreatePage {
    customers = { get: vi.fn().mockReturnValue(of([CustomerDTO.fromJS({ id: { value: 'customer-1' }, name: 'Testkunde' })])) };
    offers = { post: vi.fn().mockReturnValue(of(new OfferId({ value: 'offer-1' }))) };
    TestBed.configureTestingModule({
      imports: [OfferCreatePage],
      providers: [
        provideRouter([]),
        { provide: SmabuCustomersClient, useValue: customers },
        { provide: SmabuOffersClient, useValue: offers },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(OfferCreatePage);
    return fixture.componentInstance;
  }

  it('creates an offer for the selected customer in EUR with a new ID', async () => {
    const page = setup();
    await page.ngOnInit();
    page.form.controls.customerId.setValue('customer-1');
    page.form.markAsDirty();
    await page.save();
    expect(offers.post).toHaveBeenCalledOnce();
    const command = offers.post.mock.calls[0][0];
    expect(command.toJSON()).toEqual(expect.objectContaining({
      customerId: { value: 'customer-1' },
      currency: expect.objectContaining({ value: 'EUR', isoCode: 'EUR' }),
      taxRate: undefined,
      number: undefined,
    }));
    expect(command.offerId.value).toMatch(/^[0-9a-f-]{36}$/i);
    expect(page.form.pristine).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/offers', 'offer-1']);
  });

  it('rejects missing and unknown customers before sending a request', async () => {
    const page = setup();
    await page.ngOnInit();
    await page.save();
    expect(page.form.controls.customerId.touched).toBe(true);
    page.form.controls.customerId.setValue('unknown');
    await page.save();
    expect(page.error()).toContain('gültigen Kunden');
    expect(offers.post).not.toHaveBeenCalled();
  });

  it('blocks saving on customer load failure and allows a retry', async () => {
    const page = setup();
    customers.get.mockReturnValueOnce(throwError(() => new Error('Laden fehlgeschlagen')));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Laden fehlgeschlagen');
    expect(element.querySelector('.body')).toBeNull();
    await page.save();
    expect(offers.post).not.toHaveBeenCalled();
    const retry = Array.from(element.querySelectorAll('button')).find((button) => button.textContent?.includes('Erneut laden'));
    expect(retry).toBeDefined();
    retry?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.error()).toBeNull();
    expect(page.customers()[0].name).toBe('Testkunde');
    expect(element.querySelector('mat-select')).not.toBeNull();
  });

  it('shows a customer creation link and disables submission when no customers exist', async () => {
    setup();
    customers.get.mockReturnValue(of([]));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Es sind keine Kunden vorhanden');
    expect(element.querySelector('a[href="/customers/new"]')).not.toBeNull();
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    expect(offers.post).not.toHaveBeenCalled();
  });

  it('retains the selection after a failed save and prevents duplicate requests while saving', async () => {
    const page = setup();
    await page.ngOnInit();
    page.form.controls.customerId.setValue('customer-1');
    page.form.markAsDirty();
    const pending = new Subject<OfferId>();
    offers.post.mockReturnValue(pending);
    const saving = page.save();
    await page.save();
    expect(offers.post).toHaveBeenCalledOnce();
    pending.error(new Error('Speichern fehlgeschlagen'));
    await saving;
    expect(page.error()).toBe('Speichern fehlgeschlagen');
    expect(page.form.controls.customerId.value).toBe('customer-1');
    expect(page.form.dirty).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not create another offer if navigation fails after creation', async () => {
    const page = setup();
    vi.mocked(router.navigate).mockResolvedValue(false);
    await page.ngOnInit();
    page.form.controls.customerId.setValue('customer-1');
    await page.save();
    await page.save();
    expect(page.error()).toContain('Das Angebot wurde angelegt');
    expect(offers.post).toHaveBeenCalledOnce();
  });
});
