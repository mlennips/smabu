import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { StatusMessage } from '../../../shared/ui/status-message/status-message';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChanges, UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';
import { CatalogDTO, CatalogId, SmabuCatalogsClient, UpdateCatalogCommand } from '../../../api/generated/smabu-api-client';

@Component({
  selector: 'app-catalog-overview-page',
  imports: [DecimalPipe, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatTableModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, StatusMessage, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './catalog-overview-page.html',
  styleUrl: './catalog-overview-page.scss',
})
export class CatalogOverviewPage implements OnInit {
  readonly itemColumns = ['number', 'name', 'unit', 'price', 'isActive', 'actions'];
  readonly catalog = signal<CatalogDTO | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly form = this.fb.group({ name: this.fb.control('', Validators.required) });
  private readonly client = inject(SmabuCatalogsClient);
  private readonly changes = inject(UnsavedChanges);

  async ngOnInit(): Promise<void> {
    await this.loadCatalog();
  }

  async loadCatalog(): Promise<void> {
    if ((this.loading() && this.catalog()) || (this.catalog() && !this.changes.confirmDiscard())) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const catalog = await firstValueFrom(this.client.getDefault());
      this.catalog.set(catalog);
      this.form.patchValue({ name: catalog.name });
      this.form.markAsPristine();
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Katalog konnte nicht geladen werden.'));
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
    const catalog = this.catalog();
    if (!catalog) {
      this.error.set('Der Katalog ist nicht geladen. Bitte laden Sie die Seite erneut.');
      return;
    }

    this.loading.set(true);
    try {
      const command = new UpdateCatalogCommand({ catalogId: catalog.id, name: this.form.controls.name.value.trim() });
      await firstValueFrom(this.client.putByCatalogId(catalog.id.value, command));
      this.catalog.set(new CatalogDTO({ ...catalog, name: command.name }));
      this.form.markAsPristine();
      this.success.set('Der Katalog wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Katalog konnte nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  async deleteCatalog(): Promise<void> {
    const catalog = this.catalog();
    if (this.loading() || !catalog || !this.confirmingDelete()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.client.deleteByCatalogId(catalog.id.value));
      this.catalog.set(null);
      this.form.markAsPristine();
      this.confirmingDelete.set(false);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Der Katalog konnte nicht gelöscht werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  groupLink(catalogId: CatalogId, groupId: string): string[] {
    return ['/catalogs', catalogId.value, 'groups', groupId];
  }

  itemLink(catalogId: CatalogId, itemId: string): string[] {
    return ['/catalogs', catalogId.value, 'items', itemId];
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
