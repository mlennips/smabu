import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { SmabuCatalogsClient } from '../../../api/generated/smabu-api-client';
import { CatalogGroupEditorForm } from './catalog-group-editor-form';

describe('CatalogGroupEditorForm', () => {
  const catalogId = 'c0dd48e6-e57c-4c8f-a476-f9ddce5c065b';
  let catalogs: {
    postByCatalogIdGroups: ReturnType<typeof vi.fn>;
    putByCatalogIdGroupsByCatalogGroupId: ReturnType<typeof vi.fn>;
    getByCatalogIdGroupsByCatalogGroupId: ReturnType<typeof vi.fn>;
    deleteByCatalogIdGroupsByCatalogGroupId: ReturnType<typeof vi.fn>;
  };
  let router: { navigate: ReturnType<typeof vi.fn> };
  let fixture: ComponentFixture<CatalogGroupEditorForm>;

  function createPage(groupId: string | null): CatalogGroupEditorForm {
    catalogs = {
      postByCatalogIdGroups: vi.fn().mockReturnValue(of(undefined)),
      putByCatalogIdGroupsByCatalogGroupId: vi.fn().mockReturnValue(of(undefined)),
      getByCatalogIdGroupsByCatalogGroupId: vi.fn().mockReturnValue(of({ name: 'Dienstleistungen', description: 'Vorhanden', items: [] })),
      deleteByCatalogIdGroupsByCatalogGroupId: vi.fn().mockReturnValue(of(undefined)),
    };
    router = { navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      imports: [CatalogGroupEditorForm],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ catalogId, ...(groupId ? { catalogGroupId: groupId } : {}) }) } } },
        { provide: Router, useValue: router },
        { provide: SmabuCatalogsClient, useValue: catalogs },
      ],
    });
    fixture = TestBed.createComponent(CatalogGroupEditorForm);
    const page = fixture.componentInstance;
    page.mode = groupId ? 'edit' : 'create';
    return page;
  }

  it('creates a group with generated IDs and returns to the catalog', async () => {
    const page = createPage(null);
    await page.ngOnInit();
    page.form.setValue({ name: '  Dienstleistungen  ', description: '  Arbeiten  ' });

    await page.save();

    expect(catalogs.postByCatalogIdGroups).toHaveBeenCalledOnce();
    const command = catalogs.postByCatalogIdGroups.mock.calls[0][1];
    expect(command.catalogId.value).toBe(catalogId);
    expect(command.catalogGroupId.value).toMatch(/^[0-9a-f-]{36}$/i);
    expect(command.name).toBe('Dienstleistungen');
    expect(command.description).toBe('Arbeiten');
    expect(router.navigate).toHaveBeenCalledWith(['/catalogs']);
  });

  it('uses separate full-width rows for name and multiline description', async () => {
    createPage(null);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const fields = element.querySelectorAll('mat-card-content mat-form-field');
    expect(fields).toHaveLength(2);
    expect(fields[0].classList.contains('smabu-field-compact')).toBe(true);
    expect(fields[0].classList.contains('smabu-field-wide')).toBe(true);
    expect(fields[1].classList.contains('smabu-field-wide')).toBe(true);
    expect(fields[1].querySelector('textarea[formControlName="description"]')?.getAttribute('rows')).toBe('3');
  });

  it('does not send an invalid group name', async () => {
    const page = createPage(null);
    await page.ngOnInit();

    await page.save();

    expect(catalogs.postByCatalogIdGroups).not.toHaveBeenCalled();
    expect(page.form.controls.name.touched).toBe(true);
  });

  it('blocks editing and deletion when loading the group fails', async () => {
    const page = createPage('group-1');
    catalogs.getByCatalogIdGroupsByCatalogGroupId.mockReturnValue(throwError(() => new Error('Laden fehlgeschlagen')));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toBe('Laden fehlgeschlagen');
    expect(element.querySelector('.body')).toBeNull();
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(true);
    page.confirmingDelete.set(true);
    await page.deleteGroup();
    expect(catalogs.deleteByCatalogIdGroupsByCatalogGroupId).not.toHaveBeenCalled();
  });

  it('retains and blocks form interaction during save and keeps changes after failure', async () => {
    const page = createPage('group-1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const result = new Subject<void>();
    catalogs.putByCatalogIdGroupsByCatalogGroupId.mockReturnValue(result);
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input');
    if (!input) throw new Error('Missing input');
    input.value = 'Geändert';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const saving = page.save();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.body')?.hasAttribute('inert')).toBe(true);
    await page.save();
    expect(catalogs.putByCatalogIdGroupsByCatalogGroupId).toHaveBeenCalledTimes(1);
    result.error(new Error('Speichern fehlgeschlagen'));
    await saving;
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input')?.value).toBe('Geändert');
    expect((fixture.nativeElement as HTMLElement).querySelector('.body')?.hasAttribute('inert')).toBe(false);
    expect(page.form.dirty).toBe(true);
    expect(page.error()).toBe('Speichern fehlgeschlagen');
  });

  it('cancels or confirms deletion through the shared component without saving the form', async () => {
    const groupId = '7144a5e1-c9cd-4aeb-818f-a9176dbcb9ac';
    const page = createPage(groupId);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const footerContent = element.querySelector('.footer-content');
    expect(footerContent?.matches(':empty')).toBe(true);
    page.confirmingDelete.set(true);
    fixture.detectChanges();
    expect(footerContent?.matches(':empty')).toBe(false);
    const cancel = document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container mat-dialog-actions button')[0];
    cancel.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.confirmingDelete()).toBe(false);
    expect(footerContent?.matches(':empty')).toBe(true);
    expect(catalogs.deleteByCatalogIdGroupsByCatalogGroupId).not.toHaveBeenCalled();

    page.confirmingDelete.set(true);
    fixture.detectChanges();
    const confirmations = document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container mat-dialog-actions button:last-child');
    confirmations[confirmations.length - 1].click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(catalogs.deleteByCatalogIdGroupsByCatalogGroupId).toHaveBeenCalledExactlyOnceWith(catalogId, groupId);
    expect(catalogs.putByCatalogIdGroupsByCatalogGroupId).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/catalogs']);
    expect(page.confirmingDelete()).toBe(false);
  });

  it('announces the item constraint and prevents deleting a populated group', async () => {
    const groupId = '7144a5e1-c9cd-4aeb-818f-a9176dbcb9ac';
    const page = createPage(groupId);
    catalogs.getByCatalogIdGroupsByCatalogGroupId.mockReturnValue(of({ name: 'Dienstleistungen', description: 'Vorhanden', items: [{}, {}] }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent).toBe('Diese Gruppe enthält 2 Artikel. Verschieben oder löschen Sie alle Artikel, bevor Sie die Gruppe löschen.');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector<HTMLButtonElement>('button.delete-action')?.disabled).toBe(true);

    page.confirmingDelete.set(true);
    await page.deleteGroup();
    expect(catalogs.deleteByCatalogIdGroupsByCatalogGroupId).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
