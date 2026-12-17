import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { ChartConfiguration } from 'chart.js';
import { GetSalesDashboardReadModel, SmabuDashboardsClient, SwaggerException } from '../../../api/generated/smabu-api-client';
import { CHART_COLOR_READER } from './chart-theme';
import { SalesDashboardPage } from './sales-dashboard-page';

const chartMock = vi.hoisted(() => ({ create: vi.fn(), destroy: vi.fn() }));
vi.mock('chart.js/auto', () => ({
  default: class {
    constructor(canvas: HTMLCanvasElement, config: ChartConfiguration) { chartMock.create(canvas, config); }
    destroy(): void { chartMock.destroy(); }
  },
}));

describe('SalesDashboardPage', () => {
  it('displays the four charts, accessible data tables and no top invoices', async () => {
    const data = GetSalesDashboardReadModel.fromJS({
      customerCount: 2, invoiceCount: 3, totalSales: 2000, currency: { isoCode: 'EUR' },
      salesByYear: { valueLabels: ['2025', '2026'], series: [
        { key: 'year', label: 'Jahr', values: [800, 1200] },
        { key: 'total', label: 'Total', values: [800, 2000] },
        { key: 'customer-1', label: 'Kunde A', group: 'customer', values: [800, 1200] },
      ] },
      salesByCustomer: [{ key: 'customer-1', name: 'Kunde A', total: 2000 }],
      top3InvoicesEver: [{ key: 'invoice-1', name: 'RE-1', total: 1200 }],
    });
    const client = { getSales: vi.fn().mockReturnValue(of(data)) };
    TestBed.configureTestingModule({ imports: [SalesDashboardPage], providers: [
      { provide: SmabuDashboardsClient, useValue: client },
      { provide: CHART_COLOR_READER, useValue: () => ['rgb(1, 2, 3)', 'rgb(4, 5, 6)'] },
    ] });
    const fixture = TestBed.createComponent(SalesDashboardPage);
    fixture.detectChanges();
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('2025');
    expect(element.textContent).toContain('2026');
    expect(element.textContent).toContain('Kunde A');
    expect(element.textContent).not.toContain('RE-1');
    expect(element.textContent).not.toContain('Top-Rechnungen');
    expect(element.querySelectorAll('canvas').length).toBe(4);
    expect(element.querySelectorAll('table').length).toBe(3);
    expect(fixture.componentInstance.charts()?.trend.data.datasets[0].data).toEqual([800, 2000]);
    expect(fixture.componentInstance.charts()?.trend.data.datasets[1].data).toEqual([800, 1200]);
    expect(fixture.componentInstance.charts()?.byYear.data.datasets[0].data).toEqual([800, 1200]);
    expect(fixture.componentInstance.charts()?.byCustomer.data.datasets[0].data).toEqual([2000]);
    expect(chartMock.create).toHaveBeenCalled();
  });

  it('shows a theme error instead of silently drawing with fallback colors', async () => {
    const client = { getSales: vi.fn().mockReturnValue(of(GetSalesDashboardReadModel.fromJS({}))) };
    TestBed.configureTestingModule({ imports: [SalesDashboardPage], providers: [
      { provide: SmabuDashboardsClient, useValue: client },
      { provide: CHART_COLOR_READER, useValue: () => { throw new Error('Die Theme-Farbe fehlt.'); } },
    ] });
    const fixture = TestBed.createComponent(SalesDashboardPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Die Theme-Farbe fehlt.');
    expect((fixture.nativeElement as HTMLElement).querySelector('canvas')).toBeNull();
  });

  it('shows a server error with retry when sales cannot be loaded', async () => {
    const client = { getSales: vi.fn().mockReturnValue(throwError(() => new SwaggerException('Server error', 500, '', {}, null))) };
    TestBed.configureTestingModule({ imports: [SalesDashboardPage], providers: [{ provide: SmabuDashboardsClient, useValue: client }] });
    const fixture = TestBed.createComponent(SalesDashboardPage);
    fixture.detectChanges();
    await fixture.componentInstance.load();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('HTTP 500');
  });
});
