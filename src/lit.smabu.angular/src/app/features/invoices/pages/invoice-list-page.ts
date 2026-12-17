import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ListInvoicesDTO, SmabuInvoicesClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { ListSearch } from '../../../shared/ui/list-search/list-search';
import { ListFilter, listDate, listNumber } from '../../../shared/ui/list-search/list-filter';

@Component({
  selector: 'app-invoice-list-page',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout, ListSearch, ListFilter],
  templateUrl: './invoice-list-page.html',
})
export class InvoiceListPage implements OnInit {
  readonly columns = ['number', 'createdAt', 'customer', 'amount', 'releasedAt', 'isPaid'];
  readonly invoices = signal<ListInvoicesDTO[]>([]);
  readonly search = signal('');
  readonly searchFields = (invoice: ListInvoicesDTO) => [invoice.number?.value, listDate(invoice.createdAt), invoice.customer?.name, listNumber(invoice.amount), invoice.currency?.isoCode, invoice.releasedAt ? listDate(invoice.releasedAt) : 'Entwurf', invoice.isPaid ? 'Ja' : 'Nein'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuInvoicesClient);

  async ngOnInit(): Promise<void> {
    await this.loadInvoices();
  }

  async loadInvoices(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.invoices.set(await firstValueFrom(this.client.get()));
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnungen konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
