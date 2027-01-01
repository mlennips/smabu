import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControlName } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CustomerDTO, SmabuCommonClient, SmabuCustomersClient } from '../../../api/generated/smabu-api-client';
import { CustomerEditorForm } from './customer-editor-form';

describe('CustomerEditorForm', () => {
  const customerId = 'c0dd48e6-e57c-4c8f-a476-f9ddce5c065b';
  let customers: { post: ReturnType<typeof vi.fn>; getByCustomerId: ReturnType<typeof vi.fn> };
  let common: { getEnums: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };
  let fixture: ComponentFixture<CustomerEditorForm>;

  function createPage(id: string | null): CustomerEditorForm {
    customers = {
      post: vi.fn().mockReturnValue(of({ value: customerId })),
      getByCustomerId: vi.fn().mockReturnValue(throwError(() => new Error('Nicht gefunden'))),
    };
    common = { getEnums: vi.fn().mockReturnValue(of({ paymentMethods: [], paymentConditions: [] })) };
    router = { navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      imports: [CustomerEditorForm],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { customerId: id } : {}) } } },
        { provide: Router, useValue: router },
        { provide: SmabuCustomersClient, useValue: customers },
        { provide: SmabuCommonClient, useValue: common },
      ],
    });
    fixture = TestBed.createComponent(CustomerEditorForm);
    const page = fixture.componentInstance;
    page.mode = id ? 'edit' : 'create';
    return page;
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

  it('hides the editor after an initial load failure and refuses deletion', async () => {
    const page = createPage(customerId);
    fixture.detectChanges();
    await page.ngOnInit();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toBe('Nicht gefunden');
    expect(element.querySelector('.body')).toBeNull();
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(true);
    page.confirmingDelete.set(true);
    await page.deleteCustomer();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('requires the edit-only fields when editing', async () => {
    const page = createPage(customerId);
    await page.ngOnInit();
    page.form.controls.name.setValue('Testkunde');

    expect(page.form.controls.industryBranch.hasError('required')).toBe(true);
    expect(page.form.controls.paymentMethod.hasError('required')).toBe(true);
    expect(page.form.controls.paymentCondition.hasError('required')).toBe(true);
  });

  it('keeps nested form bindings and explicit wide fields in the shared layout', async () => {
    const page = createPage(customerId);
    customers.getByCustomerId.mockReturnValue(of(CustomerDTO.fromJS({ name: 'Testkunde', corporateDesign: {} })));
    fixture.detectChanges();
    await page.ngOnInit();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const fields = fixture.debugElement.queryAll(By.directive(FormControlName));
    const street: HTMLInputElement | undefined = fields.find((field) => field.injector.get(FormControlName).name === 'street')?.nativeElement;
    const email: HTMLInputElement | undefined = fields.find((field) => field.injector.get(FormControlName).name === 'email')?.nativeElement;
    const brand: HTMLInputElement | undefined = fields.find((field) => field.injector.get(FormControlName).name === 'brand')?.nativeElement;
    if (!street || !email || !brand) {
      throw new Error(`Expected all nested customer fields to render. Loading: ${page.loading()}, create: ${page.isCreate()}, content: ${element.textContent}`);
    }
    street.value = 'Teststraße';
    street.dispatchEvent(new Event('input'));
    email.value = 'test@example.com';
    email.dispatchEvent(new Event('input'));
    brand.value = 'Testmarke';
    brand.dispatchEvent(new Event('input'));

    expect(page.form.controls.address.controls.street.value).toBe('Teststraße');
    expect(page.form.controls.communication.controls.email.value).toBe('test@example.com');
    expect(page.form.controls.corporateDesign.controls.brand.value).toBe('Testmarke');
    expect(element.querySelectorAll('.smabu-form-grid').length).toBe(4);
    expect(element.querySelectorAll('.smabu-field-wide').length).toBe(4);
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('binds native Material color inputs in both directions and preserves accessible labels', async () => {
    const page = createPage(customerId);
    customers.getByCustomerId.mockReturnValue(of(CustomerDTO.fromJS({ name: 'Testkunde', corporateDesign: {} })));
    fixture.detectChanges();
    await page.ngOnInit();
    await fixture.whenStable();
    fixture.detectChanges();
    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="color"]');
    expect(inputs.length).toBe(2);

    for (const [index, label] of ['Primärfarbe', 'Sekundärfarbe'].entries()) {
      const field = inputs[index].closest('mat-form-field');
      expect(field?.querySelector('mat-label')?.textContent).toBe(label);
      expect(inputs[index].id).not.toBe('');
      expect(field?.querySelector('label')?.htmlFor).toBe(inputs[index].id);
    }

    page.form.controls.corporateDesign.patchValue({ color1: '#123456', color2: '#abcdef' });
    expect(inputs[0].value).toBe('#123456');
    expect(inputs[1].value).toBe('#abcdef');
    inputs[0].value = '#654321';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = '#fedcba';
    inputs[1].dispatchEvent(new Event('input'));
    inputs[0].dispatchEvent(new Event('blur'));
    expect(page.form.controls.corporateDesign.controls.color1.value).toBe('#654321');
    expect(page.form.controls.corporateDesign.controls.color2.value).toBe('#fedcba');
    expect(page.form.controls.corporateDesign.controls.color1.touched).toBe(true);

    page.form.controls.corporateDesign.controls.color1.disable();
    expect(inputs[0].disabled).toBe(true);
    expect(inputs[1].disabled).toBe(false);
  });
});
