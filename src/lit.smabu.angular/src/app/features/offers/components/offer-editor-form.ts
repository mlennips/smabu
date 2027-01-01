import { Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';
import { OfferDTO, SmabuOffersClient, UpdateOfferCommand } from '../../../api/generated/smabu-api-client';

@Component({
  selector: 'app-offer-editor-form',
  imports: [DecimalPipe, MatButtonModule, MatFormFieldModule, MatInputModule, MatTableModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './offer-editor-form.html',
})
export class OfferEditorForm implements OnInit {
  readonly offer = signal<OfferDTO | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  readonly confirmingItemDelete = signal<string | null>(null);
  readonly loaded = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    offerDate: [{ value: '', disabled: true }, Validators.required],
    expiresOn: ['', Validators.required],
  });
  readonly columns = ['position', 'details', 'quantity', 'price', 'actions'];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly client = inject(SmabuOffersClient);
  private offerId: string | null = null;

  async ngOnInit(): Promise<void> {
    this.offerId = this.route.snapshot.paramMap.get('offerId');
    if (!this.offerId) {
      this.error.set('Die Angebots-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      this.loading.set(false);
      return;
    }
    await this.loadOffer();
  }

  async refreshOffer(): Promise<void> {
    if (this.form.dirty && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
    this.form.markAsPristine();
    await this.loadOffer();
  }

  async loadOffer(): Promise<void> {
    if (!this.offerId) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      const offer = await firstValueFrom(this.client.getByOfferId(this.offerId, true));
      this.offer.set(offer);
      this.form.reset({
        offerDate: this.toDateInput(offer.offerDate),
        expiresOn: this.toDateInput(offer.expiresOn),
      });
      this.loaded.set(true);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Das Angebot konnte nicht geladen werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    const offer = this.offer();
    if (this.loading() || !this.loaded() || !this.offerId || !offer) return;
    this.error.set(null);
    this.success.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    try {
      const value = this.form.getRawValue();
      await firstValueFrom(this.client.putByOfferId(this.offerId, new UpdateOfferCommand({
        offerId: offer.id,
        taxRate: offer.taxRate,
        offerDate: this.fromDateInput(value.offerDate),
        expiresOn: this.fromDateInput(value.expiresOn),
      })));
      this.form.markAsPristine();
      this.success.set('Angebot wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Das Angebot konnte nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async deleteOffer(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.offerId || !this.offer() || !this.confirmingDelete()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.client.deleteByOfferId(this.offerId));
      this.form.markAsPristine();
      await this.router.navigate(['/offers']);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Das Angebot konnte nicht gelöscht werden. Es kann noch mit einem Auftrag verknüpft sein.'));
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  async deleteItem(): Promise<void> {
    const itemId = this.confirmingItemDelete();
    if (this.loading() || !this.loaded() || !this.offerId || !itemId || this.form.dirty) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.client.deleteByOfferIdItemsByItemId(this.offerId, itemId));
      this.confirmingItemDelete.set(null);
      await this.loadOffer();
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Die Angebotsposition konnte nicht gelöscht werden.'));
      this.confirmingItemDelete.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  itemForDeletion(): OfferDTO['items'] extends (infer T)[] | undefined ? T | null : never {
    return this.offer()?.items?.find((item) => item.id.value === this.confirmingItemDelete()) ?? null;
  }

  async downloadPdf(): Promise<void> {
    const offer = this.offer();
    if (this.loading() || !this.loaded() || !this.offerId || !offer) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const report = await firstValueFrom(this.client.getByOfferIdReport(this.offerId));
      const blobUrl = URL.createObjectURL(report.data);
      const link = document.createElement('a');
      const shortName = (offer.customer.corporateDesign?.shortName || 'Kunde').replace(/[\\/:*?"<>|]/g, '_').trim() || 'Kunde';
      link.href = blobUrl;
      link.download = `Angebot_${offer.number.value}_${shortName}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Das Angebots-PDF konnte nicht geladen werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  private toDateInput(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private fromDateInput(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
