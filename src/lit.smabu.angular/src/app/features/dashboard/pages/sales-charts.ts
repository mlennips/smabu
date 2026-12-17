import type { ChartConfiguration } from 'chart.js';
import type { GetSalesDashboardReadModel } from '../../../api/generated/smabu-api-client';

const colors = ['#e87925', '#287b91', '#d2a52c', '#a86091', '#73a553', '#6d7fbd', '#b26b4c', '#42a392'];

export function createSalesCharts(sales: GetSalesDashboardReadModel): {
  trend: ChartConfiguration;
  share: ChartConfiguration;
  byYear: ChartConfiguration;
  byCustomer: ChartConfiguration;
  hasPositiveYears: boolean;
  hasNegativeYears: boolean;
} {
  const labels = sales.salesByYear?.valueLabels ?? [];
  const series = sales.salesByYear?.series ?? [];
  const yearly = series.find((item) => item.key === 'year')?.values ?? [];
  const cumulative = series.find((item) => item.key === 'total')?.values ?? [];
  const positiveYears = labels.map((label, index) => ({ label, value: yearly[index] }))
    .filter((item): item is { label: string; value: number } => item.value !== undefined && item.value > 0);
  const customers = sales.salesByCustomer ?? [];
  const customerSeries = series.filter((item) => item.group === 'customer' && item.values?.some((value) => value !== 0));

  return {
    trend: {
      type: 'line',
      data: { labels, datasets: [
        { label: 'Gesamtumsatz', data: labels.map((_, index) => cumulative[index] ?? null), borderColor: '#e87925', backgroundColor: '#e87925', tension: 0.2 },
        { label: 'Jahresumsatz', data: labels.map((_, index) => yearly[index] ?? null), borderColor: '#e8b183', backgroundColor: '#e8b183', tension: 0.2 },
      ] },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } },
    },
    share: {
      type: 'doughnut',
      data: { labels: positiveYears.map((item) => item.label), datasets: [{ data: positiveYears.map((item) => item.value), backgroundColor: positiveYears.map((_, index) => colors[index % colors.length]) }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
    },
    byYear: {
      type: 'bar',
      data: { labels, datasets: customerSeries.map((item, index) => ({
        label: item.label,
        data: labels.map((_, yearIndex) => item.values?.[yearIndex] ?? null),
        backgroundColor: colors[index % colors.length],
      })) },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }, plugins: { legend: { display: false } } },
    },
    byCustomer: {
      type: 'bar',
      data: { labels: customers.map((customer) => customer.name), datasets: [{ label: 'Umsatz', data: customers.map((customer) => customer.total), backgroundColor: customers.map((_, index) => colors[index % colors.length]) }] },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true } }, plugins: { legend: { display: false } } },
    },
    hasPositiveYears: positiveYears.length > 0,
    hasNegativeYears: yearly.some((value) => value < 0),
  };
}
