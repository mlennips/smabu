import { Component, inject, Input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';
import {
  Address,
  Color,
  Communication,
  CorporateDesign,
  CreateCustomerCommand,
  CustomerDTO,
  CustomerId,
  EnumsResponse,
  FileReference,
  PaymentCondition,
  PaymentMethod,
  SmabuCommonClient,
  SmabuCustomersClient,
  UpdateCustomerCommand,
} from '../../../api/generated/smabu-api-client';

@Component({
  selector: 'app-customer-editor-form',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
    DeleteConfirmation,
    PageBody,
    PageLayout,
    UnsavedChangesDirective,
  ],
  templateUrl: './customer-editor-form.html',
})
export class CustomerEditorForm implements OnInit {
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  readonly paymentMethods = signal<PaymentMethod[]>([]);
  readonly paymentConditions = signal<PaymentCondition[]>([]);
  readonly isCreate = signal(false);
  @Input() mode: 'create' | 'edit' = 'edit';
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly form = this.fb.group({
    name: this.fb.control('', Validators.required),
    industryBranch: this.fb.control({ value: '', disabled: true }, Validators.required),
    vatId: this.fb.control(''),
    paymentMethod: this.fb.control({ value: '', disabled: true }, Validators.required),
    paymentCondition: this.fb.control({ value: '', disabled: true }, Validators.required),
    address: this.fb.group({
      name1: this.fb.control(''), name2: this.fb.control(''), street: this.fb.control(''), houseNumber: this.fb.control(''), postalCode: this.fb.control(''), city: this.fb.control(''), country: this.fb.control(''),
    }),
    communication: this.fb.group({
      email: this.fb.control('', Validators.email), mobil: this.fb.control(''), phone: this.fb.control(''), website: this.fb.control(''),
    }),
    corporateDesign: this.fb.group({
      brand: this.fb.control(''), shortName: this.fb.control(''), slogan: this.fb.control(''), color1: this.fb.control('#000000'), color2: this.fb.control('#000000'), logoUrl: this.fb.control(''),
    }),
  });

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly customersClient = inject(SmabuCustomersClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private customerId: string | null = null;
  existingCustomer: CustomerDTO | null = null;
  private enums: EnumsResponse | null = null;

  async ngOnInit(): Promise<void> {
    this.isCreate.set(this.mode === 'create');
    this.customerId = this.route.snapshot.paramMap.get('customerId');
    if (this.isCreate()) {
      return;
    }
    if (!this.customerId) {
      this.error.set('Die Kunden-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      return;
    }

    this.form.controls.industryBranch.enable();
    this.form.controls.paymentMethod.enable();
    this.form.controls.paymentCondition.enable();
    this.loading.set(true);
    try {
      const [customer, enums] = await Promise.all([
        firstValueFrom(this.customersClient.getByCustomerId(this.customerId)),
        firstValueFrom(this.commonClient.getEnums()),
      ]);
      this.existingCustomer = customer;
      this.enums = enums;
      this.paymentMethods.set(enums.paymentMethods);
      this.paymentConditions.set(enums.paymentConditions);
      this.populateForm(customer);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Kundendaten konnten nicht geladen werden.'));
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

    this.loading.set(true);
    try {
      const value = this.form.getRawValue();
      if (this.isCreate()) {
        const command = new CreateCustomerCommand({
          customerId: new CustomerId({ value: globalThis.crypto.randomUUID() }),
          name: value.name.trim(),
          number: undefined,
        });
        const id = await firstValueFrom(this.customersClient.post(command));
        this.form.markAsPristine();
        await this.router.navigate(['/customers', id.value]);
        return;
      }

      if (!this.customerId || !this.enums) {
        throw new Error('Kundendaten oder Auswahlwerte fehlen. Bitte laden Sie die Seite erneut.');
      }
      const paymentMethod = this.enums.paymentMethods.find((item) => item.value === value.paymentMethod);
      const paymentCondition = this.enums.paymentConditions.find((item) => item.name === value.paymentCondition);
      if (!paymentMethod || !paymentCondition) {
        throw new Error('Bitte wählen Sie eine gültige Zahlungsweise und Zahlungskondition.');
      }

      const design = new CorporateDesign();
      design.brand = value.corporateDesign.brand;
      design.shortName = value.corporateDesign.shortName;
      design.slogan = value.corporateDesign.slogan || undefined;
      design.color1 = new Color({ hex: value.corporateDesign.color1 });
      design.color2 = new Color({ hex: value.corporateDesign.color2 });
      const logoUrl = value.corporateDesign.logoUrl.trim();
      if (logoUrl) {
        const logo = new FileReference();
        logo.fileUrl = logoUrl;
        design.logo = logo;
      } else {
        design.logo = undefined;
      }

      const command = new UpdateCustomerCommand({
        customerId: new CustomerId({ value: this.customerId }),
        name: value.name.trim(),
        industryBranch: value.industryBranch.trim(),
        mainAddress: new Address(value.address),
        communication: new Communication(value.communication),
        corporateDesign: design,
        vatId: value.vatId.trim(),
        preferredPaymentMethod: paymentMethod,
        paymentCondition,
      });
      await firstValueFrom(this.customersClient.putByCustomerId(this.customerId, command));
      this.form.markAsPristine();
      this.success.set('Kundendaten wurden gespeichert.');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Kunde konnte nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async deleteCustomer(): Promise<void> {
    if (this.loading() || !this.customerId || !this.existingCustomer || !this.confirmingDelete()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.customersClient.deleteByCustomerId(this.customerId));
      this.form.markAsPristine();
      await this.router.navigate(['/customers']);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Kunde konnte nicht gelöscht werden.'));
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  private populateForm(customer: CustomerDTO): void {
    this.form.patchValue({
      name: customer.name ?? '',
      industryBranch: customer.industryBranch ?? '',
      vatId: customer.vatId ?? '',
      paymentMethod: customer.preferredPaymentMethod.value ?? '',
      paymentCondition: customer.paymentCondition.name ?? '',
      address: {
        name1: customer.mainAddress.name1 ?? '',
        name2: customer.mainAddress.name2 ?? '',
        street: customer.mainAddress.street ?? '',
        houseNumber: customer.mainAddress.houseNumber ?? '',
        postalCode: customer.mainAddress.postalCode ?? '',
        city: customer.mainAddress.city ?? '',
        country: customer.mainAddress.country ?? '',
      },
      communication: {
        email: customer.communication.email ?? '',
        mobil: customer.communication.mobil ?? '',
        phone: customer.communication.phone ?? '',
        website: customer.communication.website ?? '',
      },
      corporateDesign: {
        brand: customer.corporateDesign.brand ?? '',
        shortName: customer.corporateDesign.shortName ?? '',
        slogan: customer.corporateDesign.slogan ?? '',
        color1: customer.corporateDesign.color1.hex || '#000000',
        color2: customer.corporateDesign.color2.hex || '#000000',
        logoUrl: customer.corporateDesign.logo?.fileUrl ?? '',
      },
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
