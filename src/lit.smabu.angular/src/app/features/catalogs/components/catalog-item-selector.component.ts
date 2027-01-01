import { Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { CatalogDTO, CatalogItemDTO, SmabuCatalogsClient, Unit } from '../../../api/generated/smabu-api-client';
import { StatusMessage } from '../../../shared/ui/status-message/status-message';

@Component({
  selector: 'app-catalog-item-selector',
  imports: [MatButtonModule, MatFormFieldModule, MatSelectModule, StatusMessage],
  templateUrl: './catalog-item-selector.component.html',
  styleUrl: './catalog-item-selector.component.scss',
})
export class CatalogItemSelectorComponent implements OnInit {
  @Input() customerId = '';
  @Input() initialItemId = '';
  @Output() readonly itemSelected = new EventEmitter<CatalogItemDTO | null>();
  @Output() readonly detailsApplied = new EventEmitter<string>();
  @Output() readonly priceApplied = new EventEmitter<number>();
  @Output() readonly unitApplied = new EventEmitter<Unit>();
  readonly items = signal<CatalogItemDTO[]>([]);
  readonly selectedItemId = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuCatalogsClient);

  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const catalog: CatalogDTO = await firstValueFrom(this.client.getDefault());
      this.items.set(catalog.groups.flatMap((group) => group.items));
      this.selectedItemId.set(this.initialItemId);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Katalogartikel konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  selectedItem(): CatalogItemDTO | null {
    return this.items().find((item) => item.id.value === this.selectedItemId()) ?? null;
  }

  selectItem(itemId: string): void {
    this.selectedItemId.set(itemId);
    this.itemSelected.emit(this.selectedItem());
  }

  applyDetails(): void {
    const item = this.selectedItem();
    if (!item) {
      return;
    }
    this.detailsApplied.emit(item.name.toUpperCase() + (item.description ? `: ${item.description}` : ''));
  }

  applyPrice(): void {
    const item = this.selectedItem();
    if (!item) {
      return;
    }
    const customerPrice = item.customerPrices.find((price) => price.customerId.value === this.customerId);
    this.priceApplied.emit(customerPrice?.price ?? item.currentPrice.price ?? 0);
  }

  applyUnit(): void {
    const unit = this.selectedItem()?.unit;
    if (unit) {
      this.unitApplied.emit(unit);
    }
  }
}
