import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { GetWelcomeDashboardReadModel, SmabuDashboardsClient, SwaggerException } from '../../../api/generated/smabu-api-client';
import { AuthService } from '../../../core/auth/auth.service';
import { DashboardPage } from './dashboard-page';

describe('DashboardPage', () => {
  const data = GetWelcomeDashboardReadModel.fromJS({ customerCount: 12, invoiceCount: 7, thisYear: 2026, lastYear: 2025, salesVolumeThisYear: 2500, salesVolumeLastYear: 1800, totalSalesVolume: 4300, currency: { isoCode: 'EUR' } });
  let client: { getWelcome: ReturnType<typeof vi.fn>; getSales: ReturnType<typeof vi.fn> };
  let auth: { isAuthenticated: ReturnType<typeof vi.fn>; state: ReturnType<typeof signal<string>> };

  beforeEach(() => {
    client = { getWelcome: vi.fn().mockReturnValue(of(data)), getSales: vi.fn() };
    auth = { isAuthenticated: vi.fn().mockReturnValue(true), state: signal('signedIn') };
    TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [provideRouter([]), { provide: SmabuDashboardsClient, useValue: client }, { provide: AuthService, useValue: auth }],
    });
  });

  it('shows the signed-out welcome and does not request protected data', async () => {
    auth.isAuthenticated.mockReturnValue(false);
    auth.state.set('signedOut');
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(client.getWelcome).not.toHaveBeenCalled();
    expect(client.getSales).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href^="/login"]')?.textContent).toContain('Jetzt anmelden');
  });

  it('renders welcome figures, feature links, and create links without loading sales', async () => {
    const fixture = TestBed.createComponent(DashboardPage);
    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.metric-grid')?.textContent).toContain('12');
    expect(element.querySelector('.metric-grid')?.textContent).toContain('7');
    expect(element.querySelector('.metric-grid')?.textContent).toContain('4.300');
    expect(element.querySelector('.hero-grid')?.textContent).toContain('2026');
    expect(element.querySelector('a[href="/sales-dashboard"]')).not.toBeNull();
    expect(element.querySelector('a[href="/invoices/new"]')).not.toBeNull();
    expect(element.querySelector('a[href="/invoices/new"] .feature-icon mat-icon')?.textContent?.trim()).toBe('point_of_sale');
    expect(element.querySelector('a[href="/invoices/new"] small')?.textContent).toBe('Rechnungen');
    expect(element.querySelectorAll('svg')).toHaveLength(0);
    expect(client.getSales).not.toHaveBeenCalled();
  });

  it('distinguishes an authorization error and recovers after retry', async () => {
    client.getWelcome.mockReturnValue(throwError(() => new SwaggerException('An unexpected server error occurred.', 401, '', {}, null)));
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Bitte melden Sie sich erneut an');
    expect(element.querySelector('a[href="/customers"]')).not.toBeNull();
    client.getWelcome.mockReturnValue(of(data));
    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('.metric-grid')?.textContent).toContain('12');
  });

  it('reports server status rather than claiming an authentication failure', async () => {
    client.getWelcome.mockReturnValue(throwError(() => new SwaggerException('An unexpected server error occurred.', 500, '', {}, null)));
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('HTTP 500');
  });
});
