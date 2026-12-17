import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { GetWelcomeDashboardReadModel, SmabuDashboardsClient } from '../../../api/generated/smabu-api-client';
import { AuthService } from '../../../core/auth/auth.service';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { dashboardErrorMessage } from './dashboard-error';

@Component({
  selector: 'app-dashboard-page',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatMenuModule, RouterLink, PageBody, PageLayout],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  readonly welcome = signal<GetWelcomeDashboardReadModel | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly createLinks = [
    { name: 'Kunde erstellen', route: '/customers/new', icon: 'person_add' },
    { name: 'Angebot erstellen', route: '/offers/new', icon: 'assignment' },
    { name: 'Auftrag erstellen', route: '/orders/new', icon: 'gavel' },
    { name: 'Rechnung erstellen', route: '/invoices/new', icon: 'point_of_sale' },
    { name: 'Zahlung erstellen', route: '/payments/new', icon: 'payments' },
    { name: 'Jahresabschluss erstellen', route: '/annual-statements/new', icon: 'currency_exchange' },
  ];
  readonly areaLinks = [
    { name: 'Kunden', route: '/customers', icon: 'groups', description: 'Kunden und Stammdaten' },
    { name: 'Katalog', route: '/catalogs', icon: 'handyman', description: 'Artikel, Gruppen und Preise' },
    { name: 'Angebote', route: '/offers', icon: 'assignment', description: 'Angebote und Positionen' },
    { name: 'Aufträge', route: '/orders', icon: 'gavel', description: 'Aufträge und Verknüpfungen' },
    { name: 'Rechnungen', route: '/invoices', icon: 'point_of_sale', description: 'Rechnungen und Freigaben' },
    { name: 'Zahlungen', route: '/payments', icon: 'payments', description: 'Ein- und ausgehende Zahlungen' },
    { name: 'Jahresabschlüsse', route: '/annual-statements', icon: 'currency_exchange', description: 'Geschäftsjahre und Abschlüsse' },
    { name: 'Umsatzübersicht', route: '/sales-dashboard', icon: 'analytics', description: 'Umsätze und Entwicklungen' },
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
