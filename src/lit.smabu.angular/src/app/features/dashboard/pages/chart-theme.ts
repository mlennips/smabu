import { InjectionToken } from '@angular/core';

export const CHART_COLOR_READER = new InjectionToken<(host: HTMLElement) => string[]>('Chart color reader', {
  providedIn: 'root',
  factory: () => readChartColors,
});

const chartColorTokens = [
  '--mat-sys-primary',
  '--mat-sys-tertiary',
  '--mat-sys-error',
  '--mat-sys-secondary',
  '--mat-sys-primary-fixed-dim',
  '--mat-sys-tertiary-fixed-dim',
  '--mat-sys-error-container',
  '--mat-sys-secondary-container',
] as const;

export function readChartColors(host: HTMLElement): string[] {
  const view = host.ownerDocument.defaultView;
  if (!view) throw new Error('Das Diagramm-Theme konnte nicht gelesen werden.');

  const styles = view.getComputedStyle(host);
  const probe = host.ownerDocument.createElement('span');
  probe.hidden = true;
  host.appendChild(probe);
  try {
    return chartColorTokens.map((token) => {
      if (!styles.getPropertyValue(token).trim()) {
        throw new Error(`Die Theme-Farbe ${token} fehlt.`);
      }
      probe.style.color = `var(${token})`;
      const color = view.getComputedStyle(probe).color;
      if (!color) throw new Error(`Die Theme-Farbe ${token} konnte nicht aufgelöst werden.`);
      return color;
    });
  } finally {
    probe.remove();
  }
}
