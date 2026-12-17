import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OrderDTO, SmabuOrdersClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { ListSearch } from '../../../shared/ui/list-search/list-search';
import { ListFilter, listDate } from '../../../shared/ui/list-search/list-filter';

@Component({
  selector: 'app-order-list-page',
  imports: [DatePipe, MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout, ListSearch, ListFilter],
  templateUrl: './order-list-page.html',
})
export class OrderListPage implements OnInit {
  readonly columns = ['number', 'orderDate', 'name', 'customer', 'bunchKey', 'deadline'];
  readonly orders = signal<OrderDTO[]>([]);
  readonly search = signal('');
  readonly searchFields = (order: OrderDTO) => [order.number?.value, listDate(order.orderDate, 'dd.MM.yyyy', 'UTC'), order.name, order.customer?.name, order.bunchKey, listDate(order.deadline, 'dd.MM.yyyy HH:mm')];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuOrdersClient);

  async ngOnInit(): Promise<void> {
    await this.loadOrders();
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.orders.set(await firstValueFrom(this.client.get()));
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Aufträge konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
