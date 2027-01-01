import { readChartColors } from './chart-theme';

describe('readChartColors', () => {
  afterEach(() => vi.restoreAllMocks());

  it('resolves every theme token as a computed color and removes its probe', () => {
    const host = document.createElement('div');
    const hostStyles = document.createElement('span').style;
    const probeStyles = document.createElement('span').style;
    probeStyles.color = 'rgb(12, 34, 56)';
    const properties = vi.spyOn(hostStyles, 'getPropertyValue').mockReturnValue('light-dark(#123456, #ffffff)');
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => element === host ? hostStyles : probeStyles);

    expect(readChartColors(host)).toEqual(Array(8).fill('rgb(12, 34, 56)'));
    expect(properties).toHaveBeenCalledWith('--mat-sys-primary');
    expect(properties).toHaveBeenCalledWith('--mat-sys-tertiary-fixed-dim');
    expect(host.children).toHaveLength(0);
  });

  it('reports a missing token and removes its probe', () => {
    const host = document.createElement('div');
    const hostStyles = document.createElement('span').style;
    vi.spyOn(window, 'getComputedStyle').mockReturnValue(hostStyles);

    expect(() => readChartColors(host)).toThrow('Die Theme-Farbe --mat-sys-primary fehlt.');
    expect(host.children).toHaveLength(0);
  });
});
