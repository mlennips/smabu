import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { CatalogItemDTO, SmabuCatalogsClient, SmabuCommonClient, SmabuCustomersClient } from '../../../api/generated/smabu-api-client';
import { CatalogItemEditorForm } from './catalog-item-editor-form';

describe('CatalogItemEditorForm', () => {
  const catalogId = 'c0dd48e6-e57c-4c8f-a476-f9ddce5c065b';
  const itemId = 'a4d5fb63-a46f-4bef-8b09-32a446f38b9d';
  const groupId = '7144a5e1-c9cd-4aeb-818f-a9176dbcb9ac';
  let router: { navigate: ReturnType<typeof vi.fn> };
  let catalogs: {
    getByCatalogIdItemsByCatalogItemId: ReturnType<typeof vi.fn>;
    putByCatalogIdItemsByCatalogItemId: ReturnType<typeof vi.fn>;
    postByCatalogIdItems: ReturnType<typeof vi.fn>;
  };
  let common: { getEnums: ReturnType<typeof vi.fn> };
  let customers: { get: ReturnType<typeof vi.fn> };
  let fixture: ComponentFixture<CatalogItemEditorForm>;

  function createPage(create = false): CatalogItemEditorForm {
    catalogs = {
      getByCatalogIdItemsByCatalogItemId: vi.fn().mockReturnValue(of(CatalogItemDTO.fromJS({
        id: { value: itemId },
        catalogId: { value: catalogId },
        catalogGroupId: { value: '7144a5e1-c9cd-4aeb-818f-a9176dbcb9ac' },
        name: 'Beratung',
        description: 'Projektberatung',
        isActive: true,
        unit: { value: 'hour', name: 'Stunde', shortName: 'Std.' },
        prices: [],
        customerPrices: [],
      }))),
      putByCatalogIdItemsByCatalogItemId: vi.fn().mockReturnValue(of(undefined)),
      postByCatalogIdItems: vi.fn().mockReturnValue(of(undefined)),
    };
    common = { getEnums: vi.fn().mockReturnValue(of({ units: [{ value: 'hour', name: 'Stunde', shortName: 'Std.' }] })) };
    customers = { get: vi.fn().mockReturnValue(of([])) };
    router = { navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      imports: [CatalogItemEditorForm],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(create ? { catalogId, catalogGroupId: groupId } : { catalogId, catalogItemId: itemId }) } } },
        { provide: Router, useValue: router },
        { provide: SmabuCatalogsClient, useValue: catalogs },
        { provide: SmabuCommonClient, useValue: common },
        { provide: SmabuCustomersClient, useValue: customers },
      ],
    });
    fixture = TestBed.createComponent(CatalogItemEditorForm);
    const page = fixture.componentInstance;
    page.mode = create ? 'create' : 'edit';
    return page;
  }

  it('hides the editor and blocks deletion when the initial item load fails', async () => {
    const page = createPage();
    catalogs.getByCatalogIdItemsByCatalogItemId.mockReturnValue(throwError(() => new Error('Artikel fehlt')));
    fixture.detectChanges();
    await page.ngOnInit();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toBe('Artikel fehlt');
    expect(element.querySelector('.body')).toBeNull();
    expect(element.querySelector('header mat-slide-toggle')).toBeNull();
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(true);
    page.confirmingDelete.set(true);
    await page.deleteItem();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not show the active switch before the article has loaded', async () => {
    const page = createPage();
    const response = new Subject<CatalogItemDTO>();
    catalogs.getByCatalogIdItemsByCatalogItemId.mockReturnValue(response);
    fixture.detectChanges();
    const initializing = page.ngOnInit();
    expect((fixture.nativeElement as HTMLElement).querySelector('header mat-slide-toggle')).toBeNull();
    response.next(CatalogItemDTO.fromJS({ id: { value: itemId }, name: 'Beratung', unit: { value: 'hour' }, isActive: false, prices: [], customerPrices: [] }));
    response.complete();
    await initializing;
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('header mat-slide-toggle button')?.getAttribute('aria-checked')).toBe('false');
  });

  it.each([true, false])('arranges the article fields for create=%s', async (create) => {
    const page = createPage(create);
    fixture.detectChanges();
    await page.ngOnInit();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const fields = Array.from(element.querySelectorAll('.smabu-form-grid [formControlName]'));
    expect(fields.map((field) => field.getAttribute('formControlName'))).toEqual(
      create ? ['name', 'description'] : ['name', 'unit', 'description'],
    );
    expect(element.querySelector('[formControlName="description"]')?.closest('mat-form-field')?.classList.contains('smabu-field-wide')).toBe(true);
    expect(element.querySelector('header mat-slide-toggle') !== null).toBe(!create);
  });

  it('updates the active state as an unsaved change and locks the switch while saving', async () => {
    const page = createPage();
    fixture.detectChanges();
    await page.ngOnInit();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const toggle = element.querySelector<HTMLButtonElement>('header mat-slide-toggle button');
    if (!toggle) throw new Error('Statusschalter fehlt');
    expect(fixture.debugElement.query(By.directive(MatSlideToggle)).componentInstance.labelPosition).toBe('before');
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    toggle.click();
    fixture.detectChanges();
    expect(page.form.controls.isActive.value).toBe(false);
    expect(page.form.dirty).toBe(true);
    expect(catalogs.putByCatalogIdItemsByCatalogItemId).not.toHaveBeenCalled();
    const result = new Subject<void>();
    catalogs.putByCatalogIdItemsByCatalogItemId.mockReturnValue(result);
    const saving = page.save();
    fixture.detectChanges();
    expect(toggle.disabled).toBe(true);
    expect(catalogs.putByCatalogIdItemsByCatalogItemId.mock.calls[0][2].isActive).toBe(false);
    result.next();
    result.complete();
    await saving;
    fixture.detectChanges();
    expect(toggle.disabled).toBe(false);
    expect(page.form.pristine).toBe(true);
  });

  it('keeps an active-state change unsaved when the request fails', async () => {
    const page = createPage();
    fixture.detectChanges();
    await page.ngOnInit();
    fixture.detectChanges();
    const toggle = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('header mat-slide-toggle button');
    if (!toggle) throw new Error('Statusschalter fehlt');
    toggle.click();
    catalogs.putByCatalogIdItemsByCatalogItemId.mockReturnValue(throwError(() => new Error('Speichern fehlgeschlagen')));
    await page.save();
    fixture.detectChanges();
    expect(page.form.dirty).toBe(true);
    expect(toggle.disabled).toBe(false);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(page.error()).toBe('Speichern fehlgeschlagen');
  });

  it('creates an item with its visible fields and opens the new item', async () => {
    const page = createPage(true);
    await page.ngOnInit();
    page.form.patchValue({ name: '  Beratung  ', description: '  Projektberatung  ' });

    await page.save();

    expect(catalogs.postByCatalogIdItems).toHaveBeenCalledOnce();
    const command = catalogs.postByCatalogIdItems.mock.calls[0][1];
    expect(command.catalogId.value).toBe(catalogId);
    expect(command.catalogGroupId.value).toBe(groupId);
    expect(command.name).toBe('Beratung');
    expect(command.description).toBe('Projektberatung');
    expect(router.navigate).toHaveBeenCalledWith(['/catalogs', catalogId, 'items', command.catalogItemId.value]);
    expect(page.error()).toBeNull();
  });

  it('saves active state, unit and edited standard prices through the generated client', async () => {
    const page = createPage();
    await page.ngOnInit();
    page.form.setValue({ name: 'Beratung', description: 'Projektberatung', unit: 'hour', isActive: false });
    page.addPrice();
    page.setPrice(0, '125.50');

    await page.save();

    expect(catalogs.putByCatalogIdItemsByCatalogItemId).toHaveBeenCalledOnce();
    const command = catalogs.putByCatalogIdItemsByCatalogItemId.mock.calls[0][2];
    expect(command.catalogItemId.value).toBe(itemId);
    expect(command.name).toBe('Beratung');
    expect(command.isActive).toBe(false);
    expect(command.unit.value).toBe('hour');
    expect(command.prices).toHaveLength(1);
    expect(command.prices[0].price).toBe(125.5);
    expect(command.prices[0].validFrom).toBeInstanceOf(Date);
    expect(page.error()).toBeNull();
  });

  it('does not save an empty price or empty date and retains the original price', async () => {
    const page = createPage();
    fixture.detectChanges();
    await page.ngOnInit();
    await fixture.whenStable();
    page.addPrice();
    page.setPrice(0, '12.50');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const amount = element.querySelector<HTMLInputElement>('input[type="number"][data-price-input]');
    const date = element.querySelector<HTMLInputElement>('input[type="datetime-local"][data-price-input]');
    if (!amount || !date) throw new Error('Expected price inputs');
    amount.value = '';
    amount.dispatchEvent(new Event('input', { bubbles: true }));
    await page.save();
    expect(catalogs.putByCatalogIdItemsByCatalogItemId).not.toHaveBeenCalled();
    expect(page.prices()[0].price).toBe(12.5);
    expect(page.error()).toContain('gültige Preise');
    amount.value = '12.50';
    amount.dispatchEvent(new Event('input', { bubbles: true }));
    date.value = '';
    date.dispatchEvent(new Event('input', { bubbles: true }));
    await page.save();
    expect(catalogs.putByCatalogIdItemsByCatalogItemId).not.toHaveBeenCalled();
    expect(page.form.dirty).toBe(true);
    expect(page.error()).toContain('Datumswerte');
  });

  it('does not save when no valid unit is selected', async () => {
    const page = createPage();
    await page.ngOnInit();
    page.form.controls.unit.setValue('unknown');

    await page.save();

    expect(catalogs.putByCatalogIdItemsByCatalogItemId).not.toHaveBeenCalled();
    expect(page.error()).toContain('gültige Einheit');
  });
});
