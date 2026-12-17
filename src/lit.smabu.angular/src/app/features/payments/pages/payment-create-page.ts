import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import {
  CreatePaymentCommand, CustomerDTO, CustomerId, InvoiceId, ListInvoicesDTO, PaymentCondition,
  PaymentDirection, PaymentId, PaymentMethod, SmabuCommonClient, SmabuCustomersClient,
  SmabuInvoicesClient, SmabuPaymentsClient,
} from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-payment-create-page',
  imports: [MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './payment-create-page.html',
})
export class PaymentCreatePage implements OnInit {
  readonly customers = signal<CustomerDTO[]>([]);
  readonly invoices = signal<ListInvoicesDTO[]>([]);
  readonly paymentMethods = signal<PaymentMethod[]>([]);
  readonly paymentConditions = signal<PaymentCondition[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly created = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    direction: ['Incoming', Validators.required],
    customerId: [''],
    invoiceId: [''],
    payer: [''],
    payee: [''],
    referenceNr: ['', Validators.required],
    referenceDate: ['', Validators.required],
    amountDue: [0, Validators.required],
    dueDate: [''],
    paymentMethod: ['', Validators.required],
    paymentCondition: [''],
    details: [''],
    markAsPaid: [false],
  });
  private readonly customersClient = inject(SmabuCustomersClient);
  private readonly invoicesClient = inject(SmabuInvoicesClient);
  private readonly paymentsClient = inject(SmabuPaymentsClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [customers, invoices, enums] = await Promise.all([
        firstValueFrom(this.customersClient.get()),
        firstValueFrom(this.invoicesClient.get()),
        firstValueFrom(this.commonClient.getEnums()),
      ]);
      this.customers.set(customers);
      this.invoices.set(invoices);
      this.paymentMethods.set(enums.paymentMethods);
      this.paymentConditions.set(enums.paymentConditions);
      if (enums.paymentMethods[0]) this.form.controls.paymentMethod.setValue(enums.paymentMethods[0].value ?? '');
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlungsdaten konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  isIncoming(): boolean {
    return this.form.controls.direction.value === 'Incoming';
  }

  selectInvoice(invoiceId: string): void {
    const invoice = this.invoices().find((candidate) => candidate.id?.value === invoiceId);
    if (!invoice) return;
    this.form.controls.referenceNr.setValue(invoice.number?.displayName ?? '');
    this.form.controls.referenceDate.setValue(invoice.invoiceDate ? this.toDateInput(invoice.invoiceDate) : '');
    this.form.controls.amountDue.setValue(invoice.amount ?? 0);
    this.form.controls.payer.setValue(invoice.customer?.name ?? '');
  }

  async save(): Promise<void> {
    if (this.loading() || !this.loaded() || this.created()) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    const incoming = value.direction === 'Incoming';
    if (incoming && (!value.customerId || !value.invoiceId)) {
      this.error.set('Bitte wählen Sie für eine eingehende Zahlung Kunde und Rechnung aus.');
      return;
    }
    if (!incoming && !value.payee.trim()) {
      this.error.set('Bitte geben Sie für eine ausgehende Zahlung einen Zahlungsempfänger an.');
      return;
    }
    const method = this.paymentMethods().find((candidate) => candidate.value === value.paymentMethod);
    const condition = this.paymentConditions().find((candidate) => candidate.name === value.paymentCondition);
    if (!method) {
      this.error.set('Bitte wählen Sie eine gültige Zahlungsweise.');
      return;
    }

    this.loading.set(true);
    try {
      const id = await firstValueFrom(this.paymentsClient.post(new CreatePaymentCommand({
        paymentId: new PaymentId({ value: globalThis.crypto.randomUUID() }),
        direction: new PaymentDirection({ value: value.direction }),
        details: value.details.trim(),
        payer: incoming ? value.payer.trim() : '',
        payee: incoming ? '' : value.payee.trim(),
        customerId: incoming ? new CustomerId({ value: value.customerId }) : undefined,
        invoiceId: incoming ? new InvoiceId({ value: value.invoiceId }) : undefined,
        referenceNr: value.referenceNr.trim(),
        referenceDate: value.referenceDate ? this.fromDateInput(value.referenceDate) : undefined,
        amountDue: value.amountDue,
        dueDate: value.dueDate ? this.fromDateInput(value.dueDate) : undefined,
        paymentMethod: method,
        paymentCondition: condition ?? new PaymentCondition(),
        markAsPaid: !incoming && value.markAsPaid,
      })));
      this.created.set(true);
      this.form.markAsPristine();
      const navigated = await this.router.navigate(['/payments', id.value]);
      if (!navigated) this.error.set('Die Zahlung wurde angelegt. Bitte öffnen Sie die Zahlungsübersicht über „Zur Übersicht“.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlung konnte nicht angelegt werden.');
    } finally {
      this.loading.set(false);
    }
  }

  private toDateInput(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private fromDateInput(value: string): Date {
    return new Date(`${value}T00:00:00Z`);
  }
}
