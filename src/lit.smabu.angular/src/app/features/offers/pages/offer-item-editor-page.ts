import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  AddOfferItemCommand,
  CatalogItemDTO,
  CatalogItemId,
  OfferDTO,
  OfferId,
  OfferItemDTO,
  OfferItemId,
  Quantity,
  SmabuCommonClient,
  SmabuOffersClient,
  Unit,
  UpdateOfferItemCommand,
} from '../../../api/generated/smabu-api-client';
import { CatalogItemSelectorComponent } from '../../catalogs/components/catalog-item-selector.component';
import { StatusMessage } from '../../../shared/ui/status-message/status-message';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-offer-item-editor-page',
  imports: [DecimalPipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, CatalogItemSelectorComponent, StatusMessage, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './offer-item-editor-page.html',
})
export class OfferItemEditorPage implements OnInit {
  readonly offer = signal<OfferDTO | null>(null);
  readonly item = signal<OfferItemDTO | null>(null);
  readonly units = signal<Unit[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly isEdit = signal(false);
  readonly created = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly selectedCatalogItemId = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    details: [''],
    quantity: [1, Validators.required],
    unit: ['', Validators.required],
    unitPrice: [0, Validators.required],
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly offersClient = inject(SmabuOffersClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private offerId: string | null = null;
  private itemId: string | null = null;

  async ngOnInit(): Promise<void> {
    this.offerId = this.route.snapshot.paramMap.get('offerId');
    this.itemId = this.route.snapshot.paramMap.get('itemId');
    this.isEdit.set(!!this.itemId);
    if (!this.offerId || (this.isEdit() && !this.itemId)) {
      this.error.set('Die Angebots- oder Positions-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      this.loading.set(false);
      return;
    }
    await this.loadData();
  }

  totalPrice(): number {
    return Number(this.form.controls.quantity.value || 0) * Number(this.form.controls.unitPrice.value || 0);
  }

  selectCatalogItem(item: CatalogItemDTO | null): void {
    this.selectedCatalogItemId.set(item?.id.value ?? '');
    this.form.markAsDirty();
  }

  applyDetails(details: string): void {
    this.form.controls.details.setValue(details);
    this.form.markAsDirty();
  }

  applyPrice(price: number): void {
    this.form.controls.unitPrice.setValue(price);
    this.form.markAsDirty();
  }

  applyUnit(unit: Unit): void {
    if (unit.value) {
      this.form.controls.unit.setValue(unit.value);
      this.form.markAsDirty();
    }
  }

  async loadData(): Promise<void> {
    if (!this.offerId) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const [offer, enums] = await Promise.all([
        firstValueFrom(this.offersClient.getByOfferId(this.offerId, true)),
        firstValueFrom(this.commonClient.getEnums()),
      ]);
      this.offer.set(offer);
      this.units.set(enums.units);
      if (this.itemId) {
        const item = offer.items?.find((candidate) => candidate.id.value === this.itemId);
        if (!item) throw new Error('Die Angebotsposition wurde nicht gefunden.');
        this.item.set(item);
        this.selectedCatalogItemId.set(item.catalogItemId?.value ?? '');
        this.form.reset({
          details: item.details,
          quantity: item.quantity.value,
          unit: item.quantity.unit.value ?? '',
          unitPrice: item.unitPrice,
        });
      }
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Angebotsdaten konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    const offer = this.offer();
    if (this.loading() || !this.loaded() || !this.offerId || !offer || this.created()) return;
    this.error.set(null);
    this.success.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const unit = this.units().find((candidate) => candidate.value === this.form.controls.unit.value);
    if (!unit) {
      this.error.set('Bitte wählen Sie eine gültige Einheit.');
      return;
    }

    this.loading.set(true);
    try {
      const value = this.form.getRawValue();
      const catalogItemId = this.selectedCatalogItemId()
        ? new CatalogItemId({ value: this.selectedCatalogItemId() })
        : undefined;
      const quantity = new Quantity({ value: value.quantity, unit });
      if (this.itemId && this.item()) {
        const command = new UpdateOfferItemCommand({
          offerItemId: this.item()!.id,
          offerId: offer.id,
          details: value.details.trim(),
          quantity,
          unitPrice: value.unitPrice,
          catalogItemId,
        });
        await firstValueFrom(this.offersClient.putByOfferIdItemsByItemId(this.offerId, this.itemId, command));
        this.form.markAsPristine();
        this.success.set('Angebotsposition wurde gespeichert.');
      } else {
        const command = new AddOfferItemCommand({
          offerItemId: new OfferItemId({ value: globalThis.crypto.randomUUID() }),
          offerId: new OfferId({ value: this.offerId }),
          details: value.details.trim(),
          quantity,
          unitPrice: value.unitPrice,
          catalogItemId,
        });
        await firstValueFrom(this.offersClient.postByOfferIdItems(this.offerId, command));
        this.created.set(true);
        this.form.markAsPristine();
        const navigated = await this.router.navigate(['/offers', this.offerId]);
        if (!navigated) this.error.set('Die Position wurde angelegt. Öffnen Sie das Angebot über „Zum Angebot“.');
      }
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Angebotsposition konnte nicht gespeichert werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
