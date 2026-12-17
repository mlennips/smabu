import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OrderDTO, SmabuOrdersClient } from '../../../api/generated/smabu-api-client';
import { OrderListPage } from './order-list-page';

describe('OrderListPage', () => {
  it('renders the order fields returned by the API and links to the order editor', async () => {
    const client = {
      get: vi.fn().mockReturnValue(of([OrderDTO.fromJS({
        id: { value: 'order-1' }, number: { value: '42' }, orderDate: '2026-12-05',
        name: 'Wartung', customer: { name: 'Testkunde' }, bunchKey: 'projekt-7', deadline: '2026-12-20T14:30:00Z',
      })])),
    };
    TestBed.configureTestingModule({
      imports: [OrderListPage],
      providers: [provideRouter([]), { provide: SmabuOrdersClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(OrderListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('table')?.getAttribute('aria-label')).toBe('Aufträge');
    expect(element.querySelector('tbody a[href="/orders/order-1"]')?.textContent?.trim()).toBe('42');
    expect(Array.from(element.querySelectorAll('th'), (cell) => cell.textContent?.trim())).toEqual([
      'Nummer', 'Datum', 'Bezeichnung', 'Kunde', 'Bündel-ID', 'Deadline',
    ]);
    expect(Array.from(element.querySelectorAll('tbody td'), (cell) => cell.textContent?.trim())).toEqual([
      '42', '05.12.2026', 'Wartung', 'Testkunde', 'projekt-7', '20.12.2026 15:30',
    ]);
    expect(element.querySelector('a[href="/orders/new"]')?.getAttribute('aria-label')).toBe('Auftrag anlegen');
    expect(element.querySelector('a[href="/orders/new"] .material-icons-outlined')?.textContent).toBe('add');
    expect(element.querySelector('button[aria-label="Aktualisieren"] .material-icons-outlined')?.textContent).toBe('refresh');
    expect(client.get).toHaveBeenCalledOnce();
  });

  it('shows API errors and can retry the list request', async () => {
    const client = {
      get: vi.fn().mockReturnValueOnce(throwError(() => new Error('Netzwerkfehler'))).mockReturnValueOnce(of([])),
    };
    TestBed.configureTestingModule({
      imports: [OrderListPage],
      providers: [provideRouter([]), { provide: SmabuOrdersClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(OrderListPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Netzwerkfehler');

    await page.loadOrders();
    fixture.detectChanges();
    expect(page.error()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Keine Daten vorhanden.');
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
