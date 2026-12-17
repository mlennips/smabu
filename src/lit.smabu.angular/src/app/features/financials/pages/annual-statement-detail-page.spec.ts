import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import {
  AnnualFinancialStatementDTO,
  SmabuCommonClient,
  SmabuFinancialClient,
  SmabuPaymentsClient,
} from '../../../api/generated/smabu-api-client';
import { AnnualStatementDetailPage } from './annual-statement-detail-page';

describe('AnnualStatementDetailPage', () => {
  function configure(statement: AnnualFinancialStatementDTO, payments: unknown[]) {
    const financialClient = {
      getAnnualstatementsByAnnualFinancialStatementId: vi.fn().mockReturnValue(of(statement)),
      putAnnualstatementsByAnnualFinancialStatementIdImporttransactions: vi.fn().mockReturnValue(of(undefined)),
      putAnnualstatementsByAnnualFinancialStatementId: vi.fn().mockReturnValue(of(undefined)),
      putAnnualstatementsByAnnualFinancialStatementIdComplete: vi.fn().mockReturnValue(of(undefined)),
      putAnnualstatementsByAnnualFinancialStatementIdReopen: vi.fn().mockReturnValue(of(undefined)),
      deleteAnnualstatementsByAnnualFinancialStatementId: vi.fn().mockReturnValue(of(undefined)),
    };
    const commonClient = {
      getEnums: vi.fn().mockReturnValue(of({
        financialCategoryIncomes: [{ name: 'Umsatzeinnahmen', value: 'Revenue' }],
        financialCategoryExpenditures: [{ name: 'Büro', value: 'Office' }],
      })),
    };
    const paymentsClient = { get: vi.fn().mockReturnValue(of(payments)) };

    TestBed.configureTestingModule({
      imports: [AnnualStatementDetailPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'statement-1' } } } },
        { provide: SmabuFinancialClient, useValue: financialClient },
        { provide: SmabuCommonClient, useValue: commonClient },
        { provide: SmabuPaymentsClient, useValue: paymentsClient },
      ],
    });

    return { financialClient, paymentsClient };
  }

  it('shows how many incoming paid payments are not imported yet', async () => {
    const statement = AnnualFinancialStatementDTO.fromJS({
      id: { value: 'statement-1' }, displayName: '2025 (Open)', fiscalYear: 2025,
      period: { from: '2025-01-01T00:00:00Z', to: '2025-12-31T00:00:00Z' },
      currency: { isoCode: 'EUR', sign: 'EUR' }, status: { value: 'Open' },
      incomes: [{ date: '2025-01-01T00:00:00Z', amount: 100, description: 'Schon importiert', category: { value: 'Revenue' }, paymentId: { value: 'payment-1' }, isImported: true }],
      expenditures: [], totalIncome: 100, totalExpenditure: 0, netIncome: 100,
    });
    configure(statement, [
      { id: { value: 'payment-1' }, direction: { value: 'Incoming' }, status: { value: 'Paid' }, accountingDate: '2025-02-01T00:00:00Z' },
      { id: { value: 'payment-2' }, direction: { value: 'Incoming' }, status: { value: 'Paid' }, accountingDate: '2025-03-01T00:00:00Z' },
      { id: { value: 'payment-3' }, direction: { value: 'Outgoing' }, status: { value: 'Paid' }, accountingDate: '2025-03-01T00:00:00Z' },
    ]);

    const fixture = TestBed.createComponent(AnnualStatementDetailPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    await page.loadStatement();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const badge = element.querySelector<HTMLElement>('.new-payment-count');
    const button = badge?.closest('button');
    expect(button?.textContent).toContain('Zahlungen importieren');
    expect(badge?.textContent?.trim()).toBe('1');
    expect(badge?.getAttribute('aria-hidden')).toBe('true');
    expect(button?.getAttribute('aria-label')).toBe('Zahlungen importieren, 1 neue Zahlung');
    expect(element.textContent).not.toContain('1 neue Zahlung ist vorhanden');
  });

  it('hides the badge when no new payments exist', async () => {
    const statement = AnnualFinancialStatementDTO.fromJS({
      id: { value: 'statement-1' }, displayName: '2025 (Open)', fiscalYear: 2025,
      period: { from: '2025-01-01T00:00:00Z', to: '2025-12-31T00:00:00Z' },
      currency: { isoCode: 'EUR', sign: 'EUR' }, status: { value: 'Open' },
      incomes: [], expenditures: [], totalIncome: 0, totalExpenditure: 0, netIncome: 0,
    });
    configure(statement, []);

    const fixture = TestBed.createComponent(AnnualStatementDetailPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    await page.loadStatement();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const button = Array.from(element.querySelectorAll('button')).find((candidate) => candidate.textContent?.includes('Zahlungen importieren'));
    expect(button).toBeTruthy();
    expect(button?.querySelector('.new-payment-count')).toBeNull();
    expect(button?.hasAttribute('aria-label')).toBe(false);
    expect(element.textContent).not.toContain('Keine neuen Zahlungen zum Import vorhanden');
  });

  it('reports an error if new payments cannot be checked', async () => {
    const statement = AnnualFinancialStatementDTO.fromJS({
      id: { value: 'statement-1' }, displayName: '2025 (Open)', fiscalYear: 2025,
      period: { from: '2025-01-01T00:00:00Z', to: '2025-12-31T00:00:00Z' },
      currency: { isoCode: 'EUR', sign: 'EUR' }, status: { value: 'Open' },
      incomes: [], expenditures: [], totalIncome: 0, totalExpenditure: 0, netIncome: 0,
    });
    const { paymentsClient } = configure(statement, []);
    paymentsClient.get.mockReturnValue(throwError(() => new Error('Netzwerkfehler')));
    const fixture = TestBed.createComponent(AnnualStatementDetailPage);
    fixture.detectChanges();
    await fixture.componentInstance.loadStatement();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Neue Zahlungen konnten nicht ermittelt werden');
    expect(element.querySelector('.new-payment-count')).toBeNull();
  });
});
