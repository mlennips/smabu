import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import {
  GetOrderReferencesResponse,
  OrderDTO,
  OrderReferences,
  OrderReferenceDTOOfInvoiceId,
  OrderReferenceDTOOfOfferId,
  SmabuOrdersClient,
  UpdateOrderCommand,
  UpdateReferencesToOrderCommand,
} from '../../../api/generated/smabu-api-client';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-order-editor-form',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './order-editor-form.html',
})
export class OrderEditorForm implements OnInit {
  readonly order = signal<OrderDTO | null>(null);
  readonly references = signal<GetOrderReferencesResponse | null>(null);
  readonly selectedOffers = computed(() => this.references()?.offers.filter((item) => item.isSelected) ?? []);
  readonly selectedInvoices = computed(() => this.references()?.invoices.filter((item) => item.isSelected) ?? []);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly loaded = signal(false);
  readonly editingReferences = signal(false);
  readonly confirmingDelete = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    orderDate: ['', Validators.required],
    bunchKey: [''],
    deadline: [''],
    description: [''],
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly client = inject(SmabuOrdersClient);
  private orderId: string | null = null;
  private savedOfferIds = new Set<string>();
  private savedInvoiceIds = new Set<string>();

  async ngOnInit(): Promise<void> {
    this.orderId = this.route.snapshot.paramMap.get('orderId');
    if (!this.orderId) {
      this.error.set('Die Auftrags-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      this.loading.set(false);
      return;
    }
    await this.loadOrder();
  }

  async refreshOrder(): Promise<void> {
    if ((this.hasUnsavedOrderChanges() || this.hasUnsavedReferenceChanges()) && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
    this.form.markAsPristine();
    this.editingReferences.set(false);
    await this.loadOrder();
  }

  async loadOrder(): Promise<void> {
    if (!this.orderId) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      const [order, references] = await Promise.all([
        firstValueFrom(this.client.getByOrderId(this.orderId)),
        firstValueFrom(this.client.getByOrderIdReferences(this.orderId)),
      ]);
      this.order.set(order);
      this.references.set(references);
      this.saveReferenceBaseline(references);
      this.form.reset({
        name: order.name,
        orderDate: this.toDateInput(order.orderDate),
        bunchKey: order.bunchKey ?? '',
        deadline: order.deadline ? this.toDateTimeInput(order.deadline) : '',
        description: order.description ?? '',
      });
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Auftrag konnte nicht geladen werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async saveOrder(): Promise<void> {
    const order = this.order();
    if (this.loading() || !this.loaded() || !this.orderId || !order) return;
    this.error.set(null);
    this.success.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    try {
      const value = this.form.getRawValue();
      await firstValueFrom(this.client.putByOrderId(this.orderId, new UpdateOrderCommand({
        orderId: order.id,
        name: value.name.trim(),
        description: value.description,
        orderDate: this.fromDateInput(value.orderDate),
        bunchKey: value.bunchKey,
        deadline: value.deadline ? new Date(value.deadline) : undefined,
      })));
      this.order.set(OrderDTO.fromJS({
        ...order,
        name: value.name.trim(),
        description: value.description,
        orderDate: this.fromDateInput(value.orderDate),
        bunchKey: value.bunchKey,
        deadline: value.deadline ? new Date(value.deadline) : undefined,
      }));
      this.form.markAsPristine();
      if (this.hasUnsavedReferenceChanges()) this.form.markAsDirty();
      this.success.set('Auftrag wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Auftrag konnte nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  startReferenceEditing(): void {
    if (!this.loading() && this.loaded()) this.editingReferences.set(true);
  }

  cancelReferenceEditing(): void {
    const references = this.references();
    if (!references) return;
    this.references.set(new GetOrderReferencesResponse({
      ...references,
      offers: references.offers.map((item) => new OrderReferenceDTOOfOfferId({
        ...item,
        isSelected: this.savedOfferIds.has(item.id.value),
      })),
      invoices: references.invoices.map((item) => new OrderReferenceDTOOfInvoiceId({
        ...item,
        isSelected: this.savedInvoiceIds.has(item.id.value),
      })),
    }));
    this.editingReferences.set(false);
    if (!this.hasUnsavedOrderChanges()) this.form.markAsPristine();
  }

  setOfferSelected(id: string, selected: boolean): void {
    const references = this.references();
    if (!references) return;
    this.references.set(new GetOrderReferencesResponse({
      ...references,
      offers: references.offers.map((item) => item.id.value === id
        ? new OrderReferenceDTOOfOfferId({ ...item, isSelected: selected })
        : item),
    }));
  }

  setInvoiceSelected(id: string, selected: boolean): void {
    const references = this.references();
    if (!references) return;
    this.references.set(new GetOrderReferencesResponse({
      ...references,
      invoices: references.invoices.map((item) => item.id.value === id
        ? new OrderReferenceDTOOfInvoiceId({ ...item, isSelected: selected })
        : item),
    }));
  }

  async saveReferences(): Promise<void> {
    const order = this.order();
    const references = this.references();
    if (this.loading() || !this.loaded() || !this.orderId || !order || !references || !this.editingReferences()) return;

    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      await firstValueFrom(this.client.putByOrderIdReferences(this.orderId, new UpdateReferencesToOrderCommand({
        orderId: order.id,
        references: new OrderReferences({
          offerIds: references.offers.filter((item) => item.isSelected).map((item) => item.id),
          invoiceIds: references.invoices.filter((item) => item.isSelected).map((item) => item.id),
        }),
      })));
      this.saveReferenceBaseline(references);
      this.editingReferences.set(false);
      if (!this.hasUnsavedOrderChanges()) this.form.markAsPristine();
      this.success.set('Verknüpfungen wurden gespeichert.');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Die Verknüpfungen konnten nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async deleteOrder(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.orderId || !this.order() || !this.confirmingDelete()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.client.deleteByOrderId(this.orderId));
      this.form.markAsPristine();
      await this.router.navigate(['/orders']);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Auftrag konnte nicht gelöscht werden. Prüfen Sie, ob noch Belege mit ihm verknüpft sind.'));
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  selectedAmount(items: (OrderReferenceDTOOfOfferId | OrderReferenceDTOOfInvoiceId)[]): number {
    return items.reduce((total, item) => total + (item.isSelected ? item.amount ?? 0 : 0), 0);
  }

  private hasUnsavedOrderChanges(): boolean {
    const order = this.order();
    if (!order) return false;
    const value = this.form.getRawValue();
    return value.name !== order.name
      || value.orderDate !== this.toDateInput(order.orderDate)
      || value.bunchKey !== (order.bunchKey ?? '')
      || value.deadline !== (order.deadline ? this.toDateTimeInput(order.deadline) : '')
      || value.description !== (order.description ?? '');
  }

  private hasUnsavedReferenceChanges(): boolean {
    const references = this.references();
    if (!references) return false;
    const offerIds = references.offers.filter((item) => item.isSelected).map((item) => item.id.value);
    const invoiceIds = references.invoices.filter((item) => item.isSelected).map((item) => item.id.value);
    return offerIds.length !== this.savedOfferIds.size
      || offerIds.some((id) => !this.savedOfferIds.has(id))
      || invoiceIds.length !== this.savedInvoiceIds.size
      || invoiceIds.some((id) => !this.savedInvoiceIds.has(id));
  }

  private saveReferenceBaseline(references: GetOrderReferencesResponse): void {
    this.savedOfferIds = new Set(references.offers.filter((item) => item.isSelected).map((item) => item.id.value));
    this.savedInvoiceIds = new Set(references.invoices.filter((item) => item.isSelected).map((item) => item.id.value));
  }

  private toDateInput(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private fromDateInput(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private toDateTimeInput(value: Date): string {
    return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
