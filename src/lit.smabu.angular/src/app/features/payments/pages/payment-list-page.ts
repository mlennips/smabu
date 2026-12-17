import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PaymentDTO, SmabuPaymentsClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-payment-list-page',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout],
  templateUrl: './payment-list-page.html',
})
export class PaymentListPage implements OnInit {
  readonly columns = ['number', 'direction', 'status', 'payerPayee', 'dueDate', 'amount'];
  readonly payments = signal<PaymentDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuPaymentsClient);

  async ngOnInit(): Promise<void> {
    await this.loadPayments();
  }

  async loadPayments(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const payments = await firstValueFrom(this.client.get());
      this.payments.set(payments.sort((a, b) => b.number.value - a.number.value));
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlungen konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
