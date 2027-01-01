import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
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
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('Willkommen bei smabu');
    expect(element.querySelectorAll('.area-link')).toHaveLength(0);
    expect(element.querySelector('a[href^="/login"]')?.textContent).toContain('Jetzt anmelden');
    expect(Array.from(element.querySelectorAll('.landing-features h3'), heading => heading.textContent)).toEqual([
      'Kunden verwalten', 'Angebote & Rechnungen', 'Finanzen im Blick',
    ]);
  });

  it('renders all five figures and the create menu without loading sales', async () => {
    const fixture = TestBed.createComponent(DashboardPage);
    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const cards = element.querySelectorAll('.metric-card');
    expect(cards).toHaveLength(5);
    expect(cards[0].textContent).toContain('12');
    expect(cards[1].textContent).toContain('7');
    expect(cards[2].textContent).toContain('4.300');
    expect(cards[3].textContent).toContain('2026');
    expect(cards[3].textContent).toContain('2.500');
    expect(cards[4].textContent).toContain('2025');
    expect(cards[4].textContent).toContain('1.800');
    const areaLinks = Array.from(element.querySelectorAll('.area-link'), link => link.getAttribute('href'));
    expect(areaLinks).toEqual(['/customers', '/catalogs', '/offers', '/orders', '/invoices', '/payments', '/annual-statements', '/sales-dashboard']);
    element.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('a[href="/invoices/new"]')?.textContent).toContain('Rechnung erstellen');
    expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(6);
    expect(client.getSales).not.toHaveBeenCalled();
  });

  it('keeps area links usable while dashboard figures are loading', async () => {
    const response = new Subject<GetWelcomeDashboardReadModel>();
    client.getWelcome.mockReturnValue(response);
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Kennzahlen werden geladen');
    expect(element.querySelectorAll('.area-link')).toHaveLength(8);
    expect(client.getWelcome).toHaveBeenCalledOnce();
    expect(client.getSales).not.toHaveBeenCalled();
    response.next(data);
    response.complete();
    await fixture.whenStable();
  });

  it('distinguishes an authorization error and recovers after retry', async () => {
    client.getWelcome.mockReturnValue(throwError(() => new SwaggerException('An unexpected server error occurred.', 401, '', {}, null)));
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Bitte melden Sie sich erneut an');
    expect(element.querySelector('[aria-haspopup="menu"]')).not.toBeNull();
    expect(element.querySelectorAll('.area-link')).toHaveLength(8);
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
