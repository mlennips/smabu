import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { CreateOrderCommand, CustomerDTO, CustomerId, OrderId, SmabuCustomersClient, SmabuOrdersClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-order-create-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './order-create-page.html',
})
export class OrderCreatePage implements OnInit {
  readonly customers = signal<CustomerDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly loaded = signal(false);
  readonly created = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    customerId: ['', Validators.required],
    name: ['Neuer Auftrag', Validators.required],
    orderDate: [this.today(), Validators.required],
  });
  private readonly customersClient = inject(SmabuCustomersClient);
  private readonly ordersClient = inject(SmabuOrdersClient);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    await this.loadCustomers();
  }

  async loadCustomers(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.customers.set(await firstValueFrom(this.customersClient.get()));
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Kunden konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    if (this.loading() || !this.loaded() || this.created()) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    if (this.form.invalid || !this.customers().some((customer) => customer.id.value === value.customerId)) {
      if (this.form.valid) this.error.set('Bitte wählen Sie einen gültigen Kunden.');
      return;
    }

    this.loading.set(true);
    try {
      const orderId = await firstValueFrom(this.ordersClient.post(new CreateOrderCommand({
        orderId: new OrderId({ value: globalThis.crypto.randomUUID() }),
        customerId: new CustomerId({ value: value.customerId }),
        name: value.name.trim(),
        orderDate: this.fromDateInput(value.orderDate),
      })));
      this.created.set(true);
      this.form.markAsPristine();
      const navigated = await this.router.navigate(['/orders', orderId.value]);
      if (!navigated) this.error.set('Der Auftrag wurde angelegt. Bitte öffnen Sie die Auftragsübersicht über „Zur Übersicht“.');
    } catch (error: unknown) {
      this.error.set(this.created()
        ? 'Der Auftrag wurde angelegt, aber die Auftragsseite konnte nicht geöffnet werden.'
        : error instanceof Error ? error.message : 'Der Auftrag konnte nicht angelegt werden.');
    } finally {
      this.loading.set(false);
    }
  }

  private today(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  private fromDateInput(value: string): Date {
    return new Date(`${value}T00:00:00Z`);
  }
}
