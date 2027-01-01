import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import {
  DatePeriod,
  GetInvoiceDTO,
  PaymentCondition,
  ReleaseInvoiceCommand,
  SmabuCommonClient,
  SmabuInvoicesClient,
  UpdateInvoiceCommand,
  WithdrawReleaseInvoiceCommand,
} from '../../../api/generated/smabu-api-client';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-invoice-editor-form',
  imports: [DecimalPipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTableModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './invoice-editor-form.html',
})
export class InvoiceEditorForm implements OnInit {
  readonly invoice = signal<GetInvoiceDTO | null>(null);
  readonly paymentConditions = signal<PaymentCondition[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  readonly confirmingItemDelete = signal<string | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    performanceFrom: ['', Validators.required],
    performanceTo: [''],
    paymentCondition: ['', Validators.required],
  });
  readonly columns = ['position', 'details', 'quantity', 'price', 'actions'];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly invoicesClient = inject(SmabuInvoicesClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private invoiceId: string | null = null;

  async ngOnInit(): Promise<void> {
    this.invoiceId = this.route.snapshot.paramMap.get('invoiceId');
    if (!this.invoiceId) {
      this.error.set('Die Rechnungs-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      this.loading.set(false);
      return;
    }
    await this.loadInvoice();
  }

  async loadInvoice(): Promise<void> {
    if (!this.invoiceId) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      const [invoice, enums] = await Promise.all([
        firstValueFrom(this.invoicesClient.getByInvoiceId(this.invoiceId, true)),
        firstValueFrom(this.commonClient.getEnums()),
      ]);
      this.invoice.set(invoice);
      this.paymentConditions.set(enums.paymentConditions);
      this.form.reset({
        performanceFrom: invoice.performancePeriod?.from ? this.toDateInput(invoice.performancePeriod.from) : '',
        performanceTo: invoice.performancePeriod?.to ? this.toDateInput(invoice.performancePeriod.to) : '',
        paymentCondition: invoice.paymentCondition?.name ?? '',
      });
      if (invoice.isReleased) {
        this.form.disable({ emitEvent: false });
      } else {
        this.form.enable({ emitEvent: false });
      }
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnung konnte nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    const invoice = this.invoice();
    if (this.loading() || !this.loaded() || !this.invoiceId || !invoice || !invoice.id || !invoice.taxRate || invoice.isReleased) return;
    this.error.set(null);
    this.success.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const condition = this.paymentConditions().find((candidate) => candidate.name === this.form.controls.paymentCondition.value);
    if (!condition) {
      this.error.set('Bitte wählen Sie eine gültige Zahlungskondition.');
      return;
    }

    this.loading.set(true);
    try {
      const value = this.form.getRawValue();
      await firstValueFrom(this.invoicesClient.putByInvoiceId(this.invoiceId, new UpdateInvoiceCommand({
        invoiceId: invoice.id,
        performancePeriod: new DatePeriod({
          from: this.fromDateInput(value.performanceFrom),
          to: value.performanceTo ? this.fromDateInput(value.performanceTo) : undefined,
        }),
        taxRate: invoice.taxRate,
        invoiceDate: invoice.invoiceDate,
        paymentCondition: condition,
      })));
      this.form.markAsPristine();
      this.success.set('Rechnung wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnung konnte nicht gespeichert werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async toggleRelease(): Promise<void> {
    const invoice = this.invoice();
    if (this.loading() || !this.loaded() || !this.invoiceId || !invoice) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      if (invoice.isReleased) {
        if (!invoice.id) throw new Error('Die Rechnungs-ID fehlt.');
        await firstValueFrom(this.invoicesClient.putByInvoiceIdWithdrawrelease(this.invoiceId, new WithdrawReleaseInvoiceCommand({ invoiceId: invoice.id })));
        this.success.set('Rechnungsfreigabe wurde entzogen.');
      } else {
        if (!invoice.id) throw new Error('Die Rechnungs-ID fehlt.');
        await firstValueFrom(this.invoicesClient.putByInvoiceIdRelease(this.invoiceId, new ReleaseInvoiceCommand({ invoiceId: invoice.id, number: undefined, releasedAt: undefined })));
        this.success.set('Rechnung wurde freigegeben.');
      }
      await this.loadInvoice();
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : 'Der Freigabestatus konnte nicht geändert werden.';
      this.error.set(`${detail} Die Rechnung kann bereits geändert worden sein. Bitte aktualisieren Sie die Ansicht und prüfen Sie bei einer Freigabe auch die zugehörige Zahlung, bevor Sie es erneut versuchen.`);
      this.loading.set(false);
    }
  }

  async downloadPdf(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.invoiceId || !this.invoice()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const report = await firstValueFrom(this.invoicesClient.getByInvoiceIdReport(this.invoiceId));
      const blobUrl = URL.createObjectURL(report.data);
      const link = document.createElement('a');
      const shortName = (this.invoice()?.customer?.corporateDesign?.shortName || 'Kunde').replace(/[\\/:*?"<>|]/g, '_').trim() || 'Kunde';
      link.href = blobUrl;
      link.download = `Rechnung_${this.invoice()?.number?.value}_${shortName}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Das Rechnungs-PDF konnte nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async deleteInvoice(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.invoiceId || !this.invoice() || this.invoice()?.isReleased || !this.confirmingDelete()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.invoicesClient.deleteByInvoiceId(this.invoiceId));
      this.form.markAsPristine();
      await this.router.navigate(['/invoices']);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnung konnte nicht gelöscht werden.');
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  async deleteItem(): Promise<void> {
    const itemId = this.confirmingItemDelete();
    if (this.loading() || !this.loaded() || !this.invoiceId || !itemId || this.invoice()?.isReleased || this.form.dirty) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.invoicesClient.deleteByInvoiceIdItemsByInvoiceItemId(this.invoiceId, itemId));
      this.confirmingItemDelete.set(null);
      await this.loadInvoice();
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Rechnungsposition konnte nicht gelöscht werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async moveItem(itemId: string, direction: 'up' | 'down'): Promise<void> {
    if (this.loading() || !this.invoiceId || this.invoice()?.isReleased || this.form.dirty) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      if (direction === 'up') await firstValueFrom(this.invoicesClient.putByInvoiceIdItemsByInvoiceItemIdMoveup(this.invoiceId, itemId));
      else await firstValueFrom(this.invoicesClient.putByInvoiceIdItemsByInvoiceItemIdMovedown(this.invoiceId, itemId));
      await this.loadInvoice();
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Position konnte nicht verschoben werden.');
      this.loading.set(false);
    }
  }

  itemForDeletion(): GetInvoiceDTO['items'] extends (infer T)[] | undefined ? T | null : never {
    return this.invoice()?.items?.find((item) => item.id.value === this.confirmingItemDelete()) ?? null;
  }

  private toDateInput(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private fromDateInput(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
}
