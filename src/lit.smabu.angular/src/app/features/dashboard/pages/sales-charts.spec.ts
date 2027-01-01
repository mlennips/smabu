import { GetSalesDashboardReadModel } from '../../../api/generated/smabu-api-client';
import { createSalesCharts } from './sales-charts';

describe('createSalesCharts', () => {
  const colors = ['rgb(1, 2, 3)', 'rgb(4, 5, 6)'];

  it('aligns the chart datasets with years and retains negative and missing values', () => {
    const data = GetSalesDashboardReadModel.fromJS({
      salesByYear: { valueLabels: ['2024', '2025', '2026'], series: [
        { key: 'year', label: 'Jahr', values: [100, -20] },
        { key: 'total', label: 'Total', values: [100, 80] },
        { key: 'c1', label: 'A', group: 'customer', values: [100, -20] },
        { key: 'c2', label: 'B', group: 'customer', values: [0, 0] },
      ] },
      salesByCustomer: [{ key: 'c1', name: 'A', total: 80 }, { key: 'c2', name: 'B', total: -20 }],
    });
    const charts = createSalesCharts(data, colors);
    expect(charts.trend.data.labels).toEqual(['2024', '2025', '2026']);
    expect(charts.trend.data.datasets[0].borderColor).toBe(colors[0]);
    expect(charts.trend.data.datasets[1].borderColor).toBe(colors[1]);
    expect(charts.byCustomer.data.datasets[0].backgroundColor).toEqual(colors);
    expect(charts.trend.data.datasets[1].data).toEqual([100, -20, null]);
    expect(charts.byYear.data.datasets).toHaveLength(1);
    expect(charts.byYear.data.datasets[0].data).toEqual([100, -20, null]);
    expect(charts.byCustomer.data.datasets[0].data).toEqual([80, -20]);
    expect(charts.share.data.labels).toEqual(['2024']);
    expect(charts.share.data.datasets[0].data).toEqual([100]);
    expect(charts.hasNegativeYears).toBe(true);
  });

  it('does not fabricate a pie chart when no positive sales exist', () => {
    const charts = createSalesCharts(GetSalesDashboardReadModel.fromJS({ salesByYear: { valueLabels: ['2026'], series: [{ key: 'year', label: 'Jahr', values: [0] }] } }), colors);
    expect(charts.hasPositiveYears).toBe(false);
    expect(charts.share.data.datasets[0].data).toEqual([]);
    expect(charts.byCustomer.data.labels).toEqual([]);
  });
});
