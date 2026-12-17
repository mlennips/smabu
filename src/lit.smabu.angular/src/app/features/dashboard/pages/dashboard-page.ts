import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { GetWelcomeDashboardReadModel, SmabuDashboardsClient } from '../../../api/generated/smabu-api-client';
import { AuthService } from '../../../core/auth/auth.service';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { dashboardErrorMessage } from './dashboard-error';

@Component({
  selector: 'app-dashboard-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, PageBody, PageLayout],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  readonly welcome = signal<GetWelcomeDashboardReadModel | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly features = [
    { name: 'Umsatzübersicht', group: 'Dashboards', route: '/sales-dashboard', icon: 'analytics' },
    { name: 'Kunden', group: 'Verwaltung', route: '/customers', icon: 'groups' },
    { name: 'Katalog', group: 'Verwaltung', route: '/catalogs', icon: 'handyman' },
    { name: 'Angebote', group: 'Verkauf', route: '/offers', icon: 'assignment' },
    { name: 'Aufträge', group: 'Verkauf', route: '/orders', icon: 'gavel' },
    { name: 'Rechnungen', group: 'Verkauf', route: '/invoices', icon: 'point_of_sale' },
    { name: 'Zahlungen', group: 'Finanzen', route: '/payments', icon: 'payments' },
    { name: 'Jahresabschlüsse', group: 'Finanzen', route: '/annual-statements', icon: 'currency_exchange' },
  ];
  readonly createLinks = [
    { name: 'Kunde erstellen', group: 'Kunden', route: '/customers/new', icon: 'person_add' },
    { name: 'Angebot erstellen', group: 'Angebote', route: '/offers/new', icon: 'assignment' },
    { name: 'Auftrag erstellen', group: 'Aufträge', route: '/orders/new', icon: 'gavel' },
    { name: 'Rechnung erstellen', group: 'Rechnungen', route: '/invoices/new', icon: 'point_of_sale' },
    { name: 'Zahlung erstellen', group: 'Zahlungen', route: '/payments/new', icon: 'payments' },
    { name: 'Jahresabschluss erstellen', group: 'Jahresabschlüsse', route: '/annual-statements/new', icon: 'currency_exchange' },
  ];
  private readonly client = inject(SmabuDashboardsClient);

  async ngOnInit(): Promise<void> {
    if (this.auth.isAuthenticated()) await this.loadDashboard();
  }

  async loadDashboard(): Promise<void> {
    if (!this.auth.isAuthenticated()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      this.welcome.set(await firstValueFrom(this.client.getWelcome()));
    } catch (error: unknown) {
      this.welcome.set(null);
      this.error.set(dashboardErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  formatCurrency(value: number | undefined): string {
    if (value === undefined || value === null) return '–';
    return value.toLocaleString('de-DE', { style: 'currency', currency: this.welcome()?.currency?.isoCode ?? 'EUR' });
  }
}
