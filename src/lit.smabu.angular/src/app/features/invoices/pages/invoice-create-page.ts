import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import {
  CreateInvoiceCommand,
  Currency,
  CustomerDTO,
  CustomerId,
  DatePeriod,
  InvoiceId,
  ListInvoicesDTO,
  SmabuCustomersClient,
  SmabuInvoicesClient,
} from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-invoice-create-page',
  imports: [DecimalPipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './invoice-create-page.html',
})
export class InvoiceCreatePage implements OnInit {
  readonly customers = signal<CustomerDTO[]>([]);
  readonly invoices = signal<ListInvoicesDTO[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly created = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    customerId: ['', Validators.required],
    fiscalYear: [new Date().getFullYear(), Validators.required],
    templateId: [''],
  });
  private readonly customersClient = inject(SmabuCustomersClient);
  private readonly invoicesClient = inject(SmabuInvoicesClient);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [customers, invoices] = await Promise.all([
        firstValueFrom(this.customersClient.get()),
        firstValueFrom(this.invoicesClient.get()),
      ]);
      this.customers.set(customers);
      this.invoices.set(invoices);
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnungsdaten konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  selectTemplate(invoiceId: string): void {
    const invoice = this.invoices().find((candidate) => candidate.id?.value === invoiceId);
    if (invoice?.customer?.id?.value) {
      this.form.controls.customerId.setValue(invoice.customer.id.value);
      this.form.controls.customerId.markAsDirty();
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
      const command = new CreateInvoiceCommand({
        invoiceId: new InvoiceId({ value: globalThis.crypto.randomUUID() }),
        customerId: new CustomerId({ value: value.customerId }),
        fiscalYear: value.fiscalYear,
        currency: new Currency({ value: 'EUR', isoCode: 'EUR', name: 'Euro', sign: '€' }),
        performancePeriod: new DatePeriod({ from: new Date(), to: undefined }),
        taxRate: undefined,
        templateId: value.templateId ? new InvoiceId({ value: value.templateId }) : undefined,
      });
      const invoiceId = await firstValueFrom(this.invoicesClient.post(command));
      this.created.set(true);
      this.form.markAsPristine();
      const navigated = await this.router.navigate(['/invoices', invoiceId.value]);
      if (!navigated) this.error.set('Die Rechnung wurde angelegt. Bitte öffnen Sie die Rechnungsübersicht über „Zur Übersicht“.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnung konnte nicht angelegt werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
