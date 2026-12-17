import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OfferDTO, SmabuOffersClient } from '../../../api/generated/smabu-api-client';
import { OfferListPage } from './offer-list-page';

describe('OfferListPage', () => {
  it('renders the offer number, creation date, customer and amount returned by the API', async () => {
    const client = { get: vi.fn().mockReturnValue(of([OfferDTO.fromJS({
      id: { value: 'offer-1' }, number: { value: '123' }, createdAt: '2026-12-05T12:00:00Z',
      customer: { name: 'Testkunde' }, amount: 125.5, currency: { isoCode: 'EUR' },
    })])) };
    TestBed.configureTestingModule({
      imports: [OfferListPage],
      providers: [provideRouter([]), { provide: SmabuOffersClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(OfferListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('table')?.classList.contains('mat-mdc-table')).toBe(true);
    expect(element.querySelector('table')?.getAttribute('aria-label')).toBe('Angebote');
    expect(element.querySelector('tbody a[href="/offers/offer-1"]')?.textContent?.trim()).toBe('123');
    expect(Array.from(element.querySelectorAll('th'), (cell) => cell.textContent?.trim())).toEqual(['Nummer', 'Erstellt', 'Kunde', 'Summe']);
    expect(Array.from(element.querySelectorAll('tbody td'), (cell) => cell.textContent?.trim())).toEqual(['123', '05.12.2026', 'Testkunde', '125.50 EUR']);
    expect(element.querySelectorAll('th[scope="col"]').length).toBe(4);
    expect(client.get).toHaveBeenCalledOnce();
  });

  it('shows an error and allows retrying after a failed request', async () => {
    const client = { get: vi.fn().mockReturnValueOnce(throwError(() => new Error('Netzwerkfehler'))).mockReturnValueOnce(of([])) };
    TestBed.configureTestingModule({
      imports: [OfferListPage],
      providers: [provideRouter([]), { provide: SmabuOffersClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(OfferListPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Netzwerkfehler');

    await page.loadOffers();
    fixture.detectChanges();
    expect(page.error()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Keine Daten vorhanden.');
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href="/offers/new"]')?.getAttribute('aria-label')).toBe('Angebot anlegen');
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
