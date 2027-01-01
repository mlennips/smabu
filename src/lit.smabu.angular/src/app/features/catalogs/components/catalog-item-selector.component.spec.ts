import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CatalogDTO, CatalogItemDTO, SmabuCatalogsClient } from '../../../api/generated/smabu-api-client';
import { CatalogItemSelectorComponent } from './catalog-item-selector.component';

describe('CatalogItemSelectorComponent', () => {
  const customerId = 'c0dd48e6-e57c-4c8f-a476-f9ddce5c065b';
  const itemId = 'a4d5fb63-a46f-4bef-8b09-32a446f38b9d';

  it('applies the customer price, item details and unit for a selected catalog entry', async () => {
    const item = CatalogItemDTO.fromJS({
      id: { value: itemId },
      name: 'Beratung',
      description: 'Projektbegleitung',
      isActive: true,
      groupName: 'Leistungen',
      unit: { value: 'hour', name: 'Stunde', shortName: 'Std.' },
      currentPrice: { price: 100 },
      customerPrices: [{ customerId: { value: customerId }, price: 80 }],
    });
    const catalogs = {
      getDefault: vi.fn().mockReturnValue(of(CatalogDTO.fromJS({ groups: [{ items: [item] }] }))),
    };
    TestBed.configureTestingModule({
      imports: [CatalogItemSelectorComponent],
      providers: [{ provide: SmabuCatalogsClient, useValue: catalogs }],
    });
    const component = TestBed.createComponent(CatalogItemSelectorComponent).componentInstance;
    component.customerId = customerId;
    let selectedId = '';
    let details = '';
    let price = 0;
    let unitValue: string | undefined;
    component.itemSelected.subscribe((value) => selectedId = value?.id.value ?? '');
    component.detailsApplied.subscribe((value) => details = value);
    component.priceApplied.subscribe((value) => price = value);
    component.unitApplied.subscribe((value) => unitValue = value.value);

    await component.ngOnInit();
    component.selectItem(itemId);
    component.applyDetails();
    component.applyPrice();
    component.applyUnit();

    expect(catalogs.getDefault).toHaveBeenCalledOnce();
    expect(selectedId).toBe(itemId);
    expect(details).toBe('BERATUNG: Projektbegleitung');
    expect(price).toBe(80);
    expect(unitValue).toBe('hour');
  });

  it('restores a previously selected catalog item when editing a position', async () => {
    const catalogs = {
      getDefault: vi.fn().mockReturnValue(of(CatalogDTO.fromJS({ groups: [{ items: [{
        id: { value: itemId }, name: 'Beratung', isActive: true, unit: { value: 'hour' },
        currentPrice: { price: 100 }, customerPrices: [],
      }] }] }))),
    };
    TestBed.configureTestingModule({
      imports: [CatalogItemSelectorComponent],
      providers: [{ provide: SmabuCatalogsClient, useValue: catalogs }],
    });
    const component = TestBed.createComponent(CatalogItemSelectorComponent).componentInstance;
    component.initialItemId = itemId;
    await component.ngOnInit();
    expect(component.selectedItem()?.id.value).toBe(itemId);
  });

  it('falls back to the current catalog price when there is no customer-specific price', async () => {
    const catalogs = {
      getDefault: vi.fn().mockReturnValue(of(CatalogDTO.fromJS({ groups: [{ items: [{
        id: { value: itemId }, name: 'Beratung', isActive: true,
        unit: { value: 'hour' }, currentPrice: { price: 100 }, customerPrices: [],
      }] }] }))),
    };
    TestBed.configureTestingModule({
      imports: [CatalogItemSelectorComponent],
      providers: [{ provide: SmabuCatalogsClient, useValue: catalogs }],
    });
    const component = TestBed.createComponent(CatalogItemSelectorComponent).componentInstance;
    let price = 0;
    component.priceApplied.subscribe((value) => price = value);

    await component.ngOnInit();
    component.selectItem(itemId);
    component.applyPrice();

    expect(price).toBe(100);
  });
});
