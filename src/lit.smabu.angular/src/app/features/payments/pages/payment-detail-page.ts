import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import {
  CompletePaymentCommand, PaymentCondition, PaymentDTO, PaymentMethod, PaymentStatus,
  SmabuCommonClient, SmabuPaymentsClient, UpdatePaymentCommand,
} from '../../../api/generated/smabu-api-client';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-payment-detail-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './payment-detail-page.html',
})
export class PaymentDetailPage implements OnInit {
  readonly payment = signal<PaymentDTO | null>(null);
  readonly paymentMethods = signal<PaymentMethod[]>([]);
  readonly paymentConditions = signal<PaymentCondition[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    payer: [''],
    payee: [''],
    referenceNr: ['', Validators.required],
    referenceDate: [''],
    accountingDate: [''],
    details: [''],
    amountDue: [0, Validators.required],
    dueDate: [''],
    amountPaid: [0],
    paidAt: [''],
    paymentMethod: ['', Validators.required],
    paymentCondition: [''],
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly paymentsClient = inject(SmabuPaymentsClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private paymentId: string | null = null;

  async ngOnInit(): Promise<void> {
    this.paymentId = this.route.snapshot.paramMap.get('paymentId');
    if (!this.paymentId) {
      this.error.set('Die Zahlungs-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      this.loading.set(false);
      return;
    }
    await this.loadPayment();
  }

  async loadPayment(): Promise<void> {
    if (!this.paymentId) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      const [payment, enums] = await Promise.all([
        firstValueFrom(this.paymentsClient.getByPaymentId(this.paymentId)),
        firstValueFrom(this.commonClient.getEnums()),
      ]);
      this.payment.set(payment);
      this.paymentMethods.set(enums.paymentMethods);
      this.paymentConditions.set(enums.paymentConditions);
      this.form.reset({
        payer: payment.payer ?? '',
        payee: payment.payee ?? '',
        referenceNr: payment.referenceNr ?? '',
        referenceDate: payment.referenceDate ? this.toDateInput(payment.referenceDate) : '',
        accountingDate: payment.accountingDate ? this.toDateInput(payment.accountingDate) : '',
        details: payment.details ?? '',
        amountDue: payment.amountDue,
        dueDate: payment.dueDate ? this.toDateInput(payment.dueDate) : '',
        amountPaid: payment.amountPaid,
        paidAt: payment.paidAt ? this.toDateInput(payment.paidAt) : '',
        paymentMethod: payment.paymentMethod?.value ?? enums.paymentMethods[0]?.value ?? '',
        paymentCondition: payment.paymentCondition?.name ?? '',
      });
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlung konnte nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    const payment = this.payment();
    if (this.loading() || !this.loaded() || !this.paymentId || !payment) return;
    this.error.set(null);
    this.success.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const method = this.paymentMethods().find((candidate) => candidate.value === value.paymentMethod);
    const condition = this.paymentConditions().find((candidate) => candidate.name === value.paymentCondition);
    if (!method) {
      this.error.set('Bitte wählen Sie eine gültige Zahlungsweise.');
      return;
    }
    this.loading.set(true);
    try {
      await firstValueFrom(this.paymentsClient.putByPaymentId(this.paymentId, new UpdatePaymentCommand({
        paymentId: payment.id,
        details: value.details.trim(),
        payer: value.payer.trim(),
        payee: value.payee.trim(),
        referenceNr: value.referenceNr.trim(),
        referenceDate: value.referenceDate ? this.fromDateInput(value.referenceDate) : undefined,
        accountingDate: value.accountingDate ? this.fromDateInput(value.accountingDate) : new Date(),
        amountDue: value.amountDue,
        dueDate: value.dueDate ? this.fromDateInput(value.dueDate) : undefined,
        paymentMethod: method,
        status: payment.status,
        paymentCondition: condition ?? payment.paymentCondition,
      })));
      this.form.markAsPristine();
      this.success.set('Zahlung wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlung konnte nicht gespeichert werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async complete(): Promise<void> {
    const payment = this.payment();
    if (this.loading() || !this.loaded() || !this.paymentId || !payment || payment.status?.value !== 'Pending') return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const amount = this.form.controls.amountPaid.value > 0 ? this.form.controls.amountPaid.value : payment.amountDue;
      const paidAt = this.form.controls.paidAt.value ? this.fromDateInput(this.form.controls.paidAt.value) : new Date();
      await firstValueFrom(this.paymentsClient.putByPaymentIdComplete(this.paymentId, new CompletePaymentCommand({
        paymentId: payment.id,
        amount,
        paidAt,
      })));
      this.success.set('Zahlung wurde abgeschlossen.');
      await this.loadPayment();
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlung konnte nicht abgeschlossen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async reopen(): Promise<void> {
    const payment = this.payment();
    if (this.loading() || !this.loaded() || !this.paymentId || !payment || payment.status?.value !== 'Paid') return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.paymentsClient.putByPaymentId(this.paymentId, new UpdatePaymentCommand({
        paymentId: payment.id,
        details: this.form.controls.details.value,
        payer: this.form.controls.payer.value,
        payee: this.form.controls.payee.value,
        referenceNr: this.form.controls.referenceNr.value,
        referenceDate: this.form.controls.referenceDate.value ? this.fromDateInput(this.form.controls.referenceDate.value) : undefined,
        accountingDate: this.form.controls.accountingDate.value ? this.fromDateInput(this.form.controls.accountingDate.value) : new Date(),
        amountDue: this.form.controls.amountDue.value,
        dueDate: this.form.controls.dueDate.value ? this.fromDateInput(this.form.controls.dueDate.value) : undefined,
        paymentMethod: payment.paymentMethod,
        status: new PaymentStatus({ value: 'Pending' }),
        paymentCondition: payment.paymentCondition,
      })));
      this.form.markAsPristine();
      this.success.set('Zahlung wurde wieder geöffnet.');
      await this.loadPayment();
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlung konnte nicht wieder geöffnet werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async deletePayment(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.paymentId || !this.payment() || !this.confirmingDelete()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.paymentsClient.deleteByPaymentId(this.paymentId));
      this.form.markAsPristine();
      await this.router.navigate(['/payments']);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlung konnte nicht gelöscht werden.');
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  private toDateInput(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private fromDateInput(value: string): Date {
    return new Date(`${value}T00:00:00Z`);
  }
}
