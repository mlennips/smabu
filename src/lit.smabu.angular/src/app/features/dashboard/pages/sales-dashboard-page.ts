import { Component, computed, ElementRef, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom } from 'rxjs';
import { GetSalesDashboardReadModel, SmabuDashboardsClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { dashboardErrorMessage } from './dashboard-error';
import { DashboardChart } from './dashboard-chart';
import { CHART_COLOR_READER } from './chart-theme';
import { createSalesCharts } from './sales-charts';

@Component({
  selector: 'app-sales-dashboard-page',
  imports: [MatButtonModule, DashboardChart, PageBody, PageLayout],
  templateUrl: './sales-dashboard-page.html',
  styleUrl: './sales-dashboard-page.scss',
})
export class SalesDashboardPage implements OnInit {
  readonly sales = signal<GetSalesDashboardReadModel | null>(null);
  private readonly chartColors = signal<readonly string[]>([]);
  readonly charts = computed(() => {
    const sales = this.sales();
    return sales ? createSalesCharts(sales, this.chartColors()) : null;
  });
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuDashboardsClient);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly readChartColors = inject(CHART_COLOR_READER);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const sales = await firstValueFrom(this.client.getSales());
      this.chartColors.set(this.readChartColors(this.host.nativeElement));
      this.sales.set(sales);
    } catch (error: unknown) {
      this.sales.set(null);
      this.error.set(dashboardErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  formatCurrency(value: number | undefined): string {
    if (value === undefined || value === null) return '–';
    return value.toLocaleString('de-DE', { style: 'currency', currency: this.sales()?.currency?.isoCode ?? 'EUR' });
  }

  yearValue(index: number, key: string): number | undefined {
    return this.sales()?.salesByYear?.series?.find((series) => series.key === key)?.values?.[index];
  }

  customerChartHeight(): number {
    return Math.max(300, (this.sales()?.salesByCustomer?.length ?? 0) * 32);
  }
}
