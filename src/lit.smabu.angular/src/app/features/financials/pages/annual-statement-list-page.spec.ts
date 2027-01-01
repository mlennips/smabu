import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AnnualFinancialStatementDTO, SmabuFinancialClient } from '../../../api/generated/smabu-api-client';
import { AnnualStatementListPage } from './annual-statement-list-page';

describe('AnnualStatementListPage', () => {
  it('renders annual statements returned by the API', async () => {
    const client = { getAnnualstatements: vi.fn().mockReturnValue(of([AnnualFinancialStatementDTO.fromJS({
      id: { value: 'statement-1' }, fiscalYear: 2026, displayName: '2026 (Open)',
      status: { value: 'Open' }, totalIncome: 125.5, totalExpenditure: 25, netIncome: 100.5,
      currency: { isoCode: 'EUR' }, period: { from: '2026-01-01T00:00:00Z', to: '2026-12-31T00:00:00Z' }, incomes: [], expenditures: [],
    })])) };
    TestBed.configureTestingModule({
      imports: [AnnualStatementListPage],
      providers: [provideRouter([]), { provide: SmabuFinancialClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(AnnualStatementListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('table')?.getAttribute('aria-label')).toBe('Jahresabschlüsse');
    expect(element.textContent).toContain('2026');
    expect(element.textContent).toContain('Offen');
  });

  it('shows an error and allows retrying', async () => {
    const client = { getAnnualstatements: vi.fn().mockReturnValueOnce(throwError(() => new Error('Netzwerkfehler'))).mockReturnValueOnce(of([])) };
    TestBed.configureTestingModule({
      imports: [AnnualStatementListPage],
      providers: [provideRouter([]), { provide: SmabuFinancialClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(AnnualStatementListPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Netzwerkfehler');
    await page.loadStatements();
    fixture.detectChanges();
    expect(page.error()).toBeNull();
    expect(client.getAnnualstatements).toHaveBeenCalledTimes(2);
  });
});
