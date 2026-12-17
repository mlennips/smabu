import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CatalogDTO, SmabuCatalogsClient } from '../../../api/generated/smabu-api-client';
import { CatalogOverviewPage } from './catalog-overview-page';

describe('CatalogOverviewPage', () => {
  it('protects edits on refresh and retains them if the request fails', async () => {
    const catalog = CatalogDTO.fromJS({ id: { value: 'catalog-1' }, name: 'Katalog', groups: [] });
    const client = { getDefault: vi.fn().mockReturnValueOnce(of(catalog)).mockReturnValueOnce(throwError(() => new Error('Netzwerkfehler'))) };
    TestBed.configureTestingModule({ imports: [CatalogOverviewPage], providers: [provideRouter([]), { provide: SmabuCatalogsClient, useValue: client }] });
    const fixture = TestBed.createComponent(CatalogOverviewPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input');
    if (!input) throw new Error('Catalog name input missing');
    input.value = 'Entwurf';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await fixture.componentInstance.loadCatalog();
    expect(client.getDefault).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('Entwurf');
    await fixture.componentInstance.loadCatalog();
    fixture.detectChanges();
    expect(client.getDefault).toHaveBeenCalledTimes(2);
    expect(input.value).toBe('Entwurf');
    expect(fixture.componentInstance.form.dirty).toBe(true);
    expect(fixture.componentInstance.error()).toBe('Netzwerkfehler');
    confirm.mockRestore();
  });

  it('keeps each group table separate with item values, currency fallbacks, states and edit links', async () => {
    const catalog = CatalogDTO.fromJS({
      id: { value: 'catalog-1' }, name: 'Standardkatalog', groups: [
        { id: { value: 'group-1' }, name: 'Leistungen', items: [
          { id: { value: 'item-1' }, number: { displayName: 'A-001' }, name: 'Beratung',
            unit: { shortName: 'Std.', name: 'Stunde' }, currentPrice: { price: 125.5, currency: { isoCode: 'EUR' } }, isActive: true },
        ] },
        { id: { value: 'group-2' }, name: 'Material', items: [
          { id: { value: 'item-2' }, number: { displayName: 'A-002' }, name: 'Papier',
            unit: { name: 'Stück' }, currentPrice: { price: 5 }, currency: { isoCode: 'USD' }, isActive: false },
        ] },
        { id: { value: 'group-3' }, name: 'Leer', items: [] },
      ],
    });
    const client = { getDefault: vi.fn().mockReturnValue(of(catalog)) };
    TestBed.configureTestingModule({
      imports: [CatalogOverviewPage],
      providers: [provideRouter([]), { provide: SmabuCatalogsClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(CatalogOverviewPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const tables = element.querySelectorAll('table');
    const heading = element.querySelector('.group-heading');
    expect(heading?.querySelector('mat-card-title')?.textContent).toBe('Leistungen');
    expect(heading?.querySelector('a[href="/catalogs/catalog-1/groups/group-1"]')).not.toBeNull();
    expect(heading?.querySelector('a[aria-label="Artikel in Leistungen anlegen"]')).not.toBeNull();
    expect(tables.length).toBe(2);
    expect(tables[0].getAttribute('aria-label')).toBe('Artikel in Leistungen');
    expect(tables[1].getAttribute('aria-label')).toBe('Artikel in Material');
    for (const table of tables) {
      expect(table.classList.contains('mat-mdc-table')).toBe(true);
      expect(Array.from(table.querySelectorAll('th'), (cell) => cell.textContent?.trim())).toEqual(['Nummer', 'Artikel', 'Einheit', 'Preis', 'Status']);
      expect(table.querySelectorAll('th[scope="col"]').length).toBe(5);
    }
    expect(Array.from(tables[0].querySelectorAll('tbody td'), (cell) => cell.textContent?.trim())).toEqual(['A-001', 'Beratung', 'Std.', '125.50 EUR', 'Aktiv']);
    expect(Array.from(tables[1].querySelectorAll('tbody td'), (cell) => cell.textContent?.trim())).toEqual(['A-002', 'Papier', 'Stück', '5.00 USD', 'Inaktiv']);
    expect(tables[0].querySelector('tbody a')?.getAttribute('href')).toBe('/catalogs/catalog-1/items/item-1');
    expect(tables[1].querySelector('tbody a')?.getAttribute('href')).toBe('/catalogs/catalog-1/items/item-2');
    expect(element.textContent).toContain('Noch keine Artikel in dieser Gruppe.');
    expect(client.getDefault).toHaveBeenCalledOnce();
  });
});
