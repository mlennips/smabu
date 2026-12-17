import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { CustomerDTO, SmabuCustomersClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { ListSearch } from '../../../shared/ui/list-search/list-search';
import { ListFilter } from '../../../shared/ui/list-search/list-filter';

@Component({
  selector: 'app-customer-list-page',
  imports: [MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout, ListSearch, ListFilter],
  templateUrl: './customer-list-page.html',
})
export class CustomerListPage implements OnInit {
  readonly columns = ['number', 'name', 'shortName', 'industryBranch', 'city'];
  readonly customers = signal<CustomerDTO[]>([]);
  readonly search = signal('');
  readonly searchFields = (customer: CustomerDTO) => [customer.number?.displayName, customer.name, customer.corporateDesign?.shortName, customer.industryBranch, customer.mainAddress?.city];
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
