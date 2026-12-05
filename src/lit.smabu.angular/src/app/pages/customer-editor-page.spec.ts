import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SmabuCommonClient, SmabuCustomersClient } from '../api/generated/smabu-api-client';
import { CustomerEditorPage } from './customer-editor-page';

describe('CustomerEditorPage', () => {
  const customerId = 'c0dd48e6-e57c-4c8f-a476-f9ddce5c065b';
  let customers: { post: ReturnType<typeof vi.fn>; getByCustomerId: ReturnType<typeof vi.fn> };
  let common: { getEnums: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  function createPage(id: string | null): CustomerEditorPage {
    customers = {
      post: vi.fn().mockReturnValue(of({ value: customerId })),
      getByCustomerId: vi.fn().mockReturnValue(throwError(() => new Error('Nicht gefunden'))),
    };
    common = { getEnums: vi.fn().mockReturnValue(of({ paymentMethods: [], paymentConditions: [] })) };
    router = { navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      imports: [CustomerEditorPage],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { customerId: id } : {}) } } },
        { provide: Router, useValue: router },
      ],
    }).overrideComponent(CustomerEditorPage, {
      set: { providers: [
        { provide: SmabuCustomersClient, useValue: customers },
        { provide: SmabuCommonClient, useValue: common },
      ] },
    });
    return TestBed.createComponent(CustomerEditorPage).componentInstance;
  }

  it('creates a customer using only the visible required name', async () => {
    const page = createPage(null);
    await page.ngOnInit();
    page.form.controls.name.setValue(' Testkunde ');

    await page.save();

    expect(customers.post).toHaveBeenCalledOnce();
    expect(customers.post.mock.calls[0][0].name).toBe('Testkunde');
    expect(router.navigate).toHaveBeenCalledWith(['/customers', customerId]);
    expect(page.error()).toBeNull();
  });

  it('does not create a customer without a name', async () => {
    const page = createPage(null);
    await page.ngOnInit();

    await page.save();

    expect(customers.post).not.toHaveBeenCalled();
    expect(page.form.controls.name.touched).toBe(true);
  });

  it('requires the edit-only fields when editing', async () => {
    const page = createPage(customerId);
    await page.ngOnInit();
    page.form.controls.name.setValue('Testkunde');

    expect(page.form.controls.industryBranch.hasError('required')).toBe(true);
    expect(page.form.controls.paymentMethod.hasError('required')).toBe(true);
    expect(page.form.controls.paymentCondition.hasError('required')).toBe(true);
  });
});
