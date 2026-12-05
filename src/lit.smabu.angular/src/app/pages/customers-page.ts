import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { CustomerDTO, SmabuCustomersClient } from '../api/generated/smabu-api-client';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-customers-page',
  imports: [MatButtonModule, MatCardModule, MatProgressSpinnerModule, RouterLink],
  providers: [{
    provide: SmabuCustomersClient,
    useFactory: (http: HttpClient) => new SmabuCustomersClient(http, environment.apiBaseUrl),
    deps: [HttpClient],
  }],
  templateUrl: './customers-page.html',
  styleUrl: './customers-page.scss',
})
export class CustomersPage implements OnInit {
  readonly customers = signal<CustomerDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuCustomersClient);

  async ngOnInit(): Promise<void> {
    await this.loadCustomers();
  }

  async loadCustomers(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.customers.set(await firstValueFrom(this.client.get()));
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Die Kunden konnten nicht geladen werden.';
  }
}
