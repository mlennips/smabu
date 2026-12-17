import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CustomerDTO, SmabuCustomersClient } from '../../../api/generated/smabu-api-client';
import { CustomerListPage } from './customer-list-page';

describe('CustomerListPage', () => {
  it('renders all Material columns and customer links and updates rows after reloading', async () => {
    const customer = CustomerDTO.fromJS({
      id: { value: 'customer-1' }, number: { displayName: 'K-001' }, name: 'Testkunde',
      corporateDesign: { shortName: 'TK' }, industryBranch: 'Beratung', mainAddress: { city: 'Berlin' },
    });
    const client = { get: vi.fn().mockReturnValueOnce(of([customer])).mockReturnValueOnce(of([])) };
    TestBed.configureTestingModule({
      imports: [CustomerListPage],
      providers: [provideRouter([]), { provide: SmabuCustomersClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(CustomerListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const table = element.querySelector('table');
    expect(table?.classList.contains('mat-mdc-table')).toBe(true);
    expect(table?.getAttribute('aria-label')).toBe('Kunden');
    expect(Array.from(element.querySelectorAll('th'), (cell) => cell.textContent?.trim())).toEqual(['Nummer', 'Name', 'Kurzname', 'Branche', 'Ort']);
    expect(Array.from(element.querySelectorAll('tbody td'), (cell) => cell.textContent?.trim())).toEqual(['K-001', 'Testkunde', 'TK', 'Beratung', 'Berlin']);
    expect(element.querySelector('tbody td:first-child a')?.getAttribute('href')).toBe('/customers/customer-1');
    expect(element.querySelectorAll('th[scope="col"]').length).toBe(5);

    const refresh = element.querySelector<HTMLButtonElement>('button[aria-label="Aktualisieren"]');
    expect(refresh?.querySelector('.material-icons-outlined')?.textContent).toBe('refresh');
    expect(element.querySelector('a[href="/customers/new"]')?.getAttribute('aria-label')).toBe('Kunden anlegen');
    refresh?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector('table')).toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent).toBe('Keine Daten vorhanden.');
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
