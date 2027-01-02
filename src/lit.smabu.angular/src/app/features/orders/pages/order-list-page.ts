import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OrderDTO, SmabuOrdersClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-order-list-page',
  imports: [DatePipe, MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout],
  templateUrl: './order-list-page.html',
})
export class OrderListPage implements OnInit {
  readonly columns = ['number', 'orderDate', 'name', 'customer', 'bunchKey', 'deadline'];
  readonly orders = signal<OrderDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuOrdersClient);

  formatDeadline(deadline: Date): string {
    const parts = new Intl.DateTimeFormat('de-DE', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(deadline);
    const value = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? '';

    return `${value('day')}.${value('month')}.${value('year')} ${value('hour')}:${value('minute')}`;
  }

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
