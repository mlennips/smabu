import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { CreateOfferCommand, Currency, CustomerDTO, CustomerId, OfferId, SmabuCustomersClient, SmabuOffersClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-offer-create-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './offer-create-page.html',
})
export class OfferCreatePage implements OnInit {
  readonly customers = signal<CustomerDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly loaded = signal(false);
  readonly created = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    customerId: ['', Validators.required],
  });
  private readonly customersClient = inject(SmabuCustomersClient);
  private readonly offersClient = inject(SmabuOffersClient);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    await this.loadCustomers();
  }

  async loadCustomers(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.customers.set(await firstValueFrom(this.customersClient.get()));
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Kunden konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    if (this.loading() || !this.loaded() || this.created()) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    const customerId = this.form.controls.customerId.value;
    if (this.form.invalid || !this.customers().some((customer) => customer.id.value === customerId)) {
      if (this.form.valid) this.error.set('Bitte wählen Sie einen gültigen Kunden.');
      return;
    }

    this.loading.set(true);
    try {
      const command = new CreateOfferCommand({
        offerId: new OfferId({ value: globalThis.crypto.randomUUID() }),
        customerId: new CustomerId({ value: customerId }),
        currency: new Currency({ value: 'EUR', isoCode: 'EUR', name: 'Euro', sign: '€' }),
        taxRate: undefined,
        number: undefined,
      });
      const offerId = await firstValueFrom(this.offersClient.post(command));
      this.created.set(true);
      this.form.markAsPristine();
      const navigated = await this.router.navigate(['/offers', offerId.value]);
      if (!navigated) this.error.set('Das Angebot wurde angelegt. Bitte öffnen Sie die Angebotsübersicht über „Zur Übersicht“.');
    } catch (error: unknown) {
      this.error.set(this.created()
        ? 'Das Angebot wurde angelegt, aber die Angebotsübersicht konnte nicht geöffnet werden.'
        : error instanceof Error ? error.message : 'Das Angebot konnte nicht angelegt werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
