import { Component, ElementRef, inject, Input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { StatusMessage } from '../../../shared/ui/status-message/status-message';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';
import {
  AddCatalogItemCommand,
  CatalogItemDTO,
  CatalogItemId,
  CatalogItemPrice,
  CatalogGroupId,
  CatalogId,
  CustomerCatalogItemPrice,
  CustomerDTO,
  CustomerId,
  SmabuCatalogsClient,
  SmabuCommonClient,
  SmabuCustomersClient,
  Unit,
  UpdateCatalogItemCommand,
} from '../../../api/generated/smabu-api-client';

@Component({
  selector: 'app-catalog-item-editor-form',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatSlideToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
    DeleteConfirmation,
    StatusMessage,
    PageBody,
    PageLayout,
    UnsavedChangesDirective,
  ],
  templateUrl: './catalog-item-editor-form.html',
  styleUrl: './catalog-item-editor-form.scss',
})
export class CatalogItemEditorForm implements OnInit {
  readonly item = signal<CatalogItemDTO | null>(null);
  readonly isCreate = signal(true);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  @Input() mode: 'create' | 'edit' = 'edit';
  readonly units = signal<Unit[]>([]);
  readonly customers = signal<CustomerDTO[]>([]);
  readonly prices = signal<CatalogItemPrice[]>([]);
  readonly customerPrices = signal<CustomerCatalogItemPrice[]>([]);
  readonly selectedCustomerId = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    unit: [{ value: '', disabled: true }, Validators.required],
    isActive: [true],
  });
  private readonly route = inject(ActivatedRoute);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);
  private readonly catalogsClient = inject(SmabuCatalogsClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private readonly customersClient = inject(SmabuCustomersClient);
  private catalogId: string | null = null;
  private groupId: string | null = null;
  private itemId: string | null = null;

  get groupBreadcrumbLink(): string[] | null {
    const groupId = this.groupId || this.item()?.catalogGroupId?.value;
    return this.catalogId && groupId ? ['/catalogs', this.catalogId, 'groups', groupId] : null;
  }

  async ngOnInit(): Promise<void> {
    this.isCreate.set(this.mode === 'create');
    this.catalogId = this.route.snapshot.paramMap.get('catalogId');
    this.groupId = this.route.snapshot.paramMap.get('catalogGroupId');
    this.itemId = this.route.snapshot.paramMap.get('catalogItemId');
    if (!this.catalogId) {
      this.error.set('Die Katalog-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      return;
    }
    if (this.isCreate()) {
      if (!this.groupId) {
        this.error.set('Zum Anlegen eines Artikels muss eine Gruppe angegeben sein.');
        return;
      }
      this.form.controls.description.addValidators(Validators.required);
      this.form.controls.description.updateValueAndValidity();
      return;
    }
    if (!this.itemId) {
      this.error.set('Die Artikel-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      return;
    }

    this.form.controls.unit.enable();
    this.loading.set(true);
    try {
      const [item, enums, customers] = await Promise.all([
        firstValueFrom(this.catalogsClient.getByCatalogIdItemsByCatalogItemId(this.catalogId, this.itemId)),
        firstValueFrom(this.commonClient.getEnums()),
        firstValueFrom(this.customersClient.get()),
      ]);
      this.item.set(item);
      this.units.set(enums.units);
      this.customers.set(customers);
      this.prices.set(item.prices);
      this.customerPrices.set(item.customerPrices);
      this.form.patchValue({
        name: item.name,
        description: item.description,
        unit: item.unit.value ?? '',
        isActive: item.isActive,
      });
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Artikeldaten, Einheiten oder Kunden konnten nicht geladen werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    if (this.loading()) return;
    this.error.set(null);
    this.success.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.catalogId) {
      this.error.set('Die Katalog-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      return;
    }
    const invalidPrice = this.element.nativeElement.querySelector<HTMLInputElement>('input[data-price-input]:invalid');
    if (invalidPrice) {
      this.error.set('Bitte geben Sie gültige Preise und Datumswerte ein.');
      invalidPrice.focus();
      return;
    }

    this.loading.set(true);
    try {
      const value = this.form.getRawValue();
      if (this.isCreate()) {
        if (!this.groupId) {
          throw new Error('Die Zielgruppe fehlt. Bitte öffnen Sie die Seite erneut.');
        }
        const itemId = globalThis.crypto.randomUUID();
        const command = new AddCatalogItemCommand({
          catalogItemId: new CatalogItemId({ value: itemId }),
          catalogId: new CatalogId({ value: this.catalogId }),
          catalogGroupId: new CatalogGroupId({ value: this.groupId }),
          name: value.name.trim(),
          description: value.description.trim(),
        });
        await firstValueFrom(this.catalogsClient.postByCatalogIdItems(this.catalogId, command));
        this.form.markAsPristine();
        await this.router.navigate(['/catalogs', this.catalogId, 'items', itemId]);
        return;
      }

      const item = this.item();
      const unit = this.units().find((candidate) => candidate.value === value.unit);
      if (!this.itemId || !item || !unit) {
        throw new Error('Artikel oder gültige Einheit fehlen. Bitte laden Sie die Seite erneut.');
      }
      const command = new UpdateCatalogItemCommand({
        catalogItemId: new CatalogItemId({ value: this.itemId }),
        catalogId: new CatalogId({ value: this.catalogId }),
        name: value.name.trim(),
        description: value.description.trim(),
        isActive: value.isActive,
        unit: new Unit({ value: unit.value, name: unit.name, shortName: unit.shortName }),
        prices: this.prices(),
        customerPrices: this.customerPrices(),
      });
      await firstValueFrom(this.catalogsClient.putByCatalogIdItemsByCatalogItemId(this.catalogId, this.itemId, command));
      this.form.markAsPristine();
      this.success.set('Der Artikel wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Artikel konnte nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  setActive(active: boolean): void {
    this.form.controls.isActive.setValue(active);
    this.form.controls.isActive.markAsDirty();
  }

  addPrice(): void {
    this.form.markAsDirty();
    this.prices.update((prices) => [...prices, new CatalogItemPrice({ price: 0, validFrom: new Date() })]);
  }

  setPrice(index: number, amount: string): void {
    const price = Number(amount);
    if (!amount.trim() || !Number.isFinite(price) || price < 0) {
      return;
    }
    this.form.markAsDirty();
    this.prices.update((prices) => prices.map((entry, currentIndex) => currentIndex === index
      ? new CatalogItemPrice({ price, validFrom: entry.validFrom, currency: entry.currency })
      : entry));
  }

  setPriceDate(index: number, value: string): void {
    const validFrom = new Date(value);
    if (!Number.isFinite(validFrom.getTime())) {
      return;
    }
    this.form.markAsDirty();
    this.prices.update((prices) => prices.map((entry, currentIndex) => currentIndex === index
      ? new CatalogItemPrice({ price: entry.price, validFrom, currency: entry.currency })
      : entry));
  }

  removePrice(index: number): void {
    this.form.markAsDirty();
    this.prices.update((prices) => prices.filter((_, currentIndex) => currentIndex !== index));
  }

  addCustomerPrice(): void {
    const customerId = this.selectedCustomerId();
    if (!customerId || this.customerPrices().some((price) => price.customerId.value === customerId)) {
      return;
    }
    this.form.markAsDirty();
    this.customerPrices.update((prices) => [
      ...prices,
      new CustomerCatalogItemPrice({ customerId: new CustomerId({ value: customerId }), price: 0, validFrom: new Date() }),
    ]);
    this.selectedCustomerId.set('');
  }

  setCustomerPrice(customerId: string, amount: string): void {
    const price = Number(amount);
    if (!amount.trim() || !Number.isFinite(price) || price < 0) {
      return;
    }
    this.form.markAsDirty();
    this.customerPrices.update((prices) => prices.map((entry) => entry.customerId.value === customerId
      ? new CustomerCatalogItemPrice({ customerId: entry.customerId, price, validFrom: entry.validFrom, currency: entry.currency })
      : entry));
  }

  removeCustomerPrice(customerId: string): void {
    this.form.markAsDirty();
    this.customerPrices.update((prices) => prices.filter((entry) => entry.customerId.value !== customerId));
  }

  availableCustomers(): CustomerDTO[] {
    return this.customers().filter((customer) => !this.customerPrices().some((price) => price.customerId.value === customer.id.value));
  }

  dateForInput(value: Date): string {
    const date = new Date(value);
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 16);
  }

  async deleteItem(): Promise<void> {
    if (this.loading() || !this.catalogId || !this.itemId || !this.item() || !this.confirmingDelete()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.catalogsClient.deleteByCatalogIdItemsByCatalogItemId(this.catalogId, this.itemId));
      this.form.markAsPristine();
      await this.router.navigate(['/catalogs']);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Artikel konnte nicht gelöscht werden.'));
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  customerName(customerId: string): string {
    return this.customers().find((customer) => customer.id.value === customerId)?.name ?? 'Unbekannter Kunde';
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
