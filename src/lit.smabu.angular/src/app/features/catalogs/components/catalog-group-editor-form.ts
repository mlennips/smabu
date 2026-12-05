import { Component, inject, Input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';
import {
  AddCatalogGroupCommand,
  CatalogGroupDTO,
  CatalogGroupId,
  CatalogId,
  SmabuCatalogsClient,
  UpdateCatalogGroupCommand,
} from '../../../api/generated/smabu-api-client';

@Component({
  selector: 'app-catalog-group-editor-form',
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './catalog-group-editor-form.html',
})
export class CatalogGroupEditorForm implements OnInit {
  readonly group = signal<CatalogGroupDTO | null>(null);
  readonly isCreate = signal(true);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  @Input() mode: 'create' | 'edit' = 'edit';
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    description: [''],
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly client = inject(SmabuCatalogsClient);
  private catalogId: string | null = null;
  private groupId: string | null = null;

  async ngOnInit(): Promise<void> {
    this.isCreate.set(this.mode === 'create');
    this.catalogId = this.route.snapshot.paramMap.get('catalogId');
    this.groupId = this.route.snapshot.paramMap.get('catalogGroupId');
    if (this.isCreate()) {
      return;
    }
    if (!this.catalogId || !this.groupId) {
      this.error.set('Die Kataloggruppe ist unvollständig adressiert.');
      return;
    }

    this.loading.set(true);
    try {
      const group = await firstValueFrom(this.client.getByCatalogIdGroupsByCatalogGroupId(this.catalogId, this.groupId));
      this.group.set(group);
      this.form.patchValue({ name: group.name, description: group.description });
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Die Gruppe konnte nicht geladen werden.'));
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
    if (!this.catalogId) {
      this.error.set('Die Katalog-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      return;
    }

    this.loading.set(true);
    try {
      const name = this.form.controls.name.value.trim();
      const description = this.form.controls.description.value.trim();
      if (this.isCreate()) {
        const groupId = globalThis.crypto.randomUUID();
        const command = new AddCatalogGroupCommand({
          catalogId: new CatalogId({ value: this.catalogId }),
          catalogGroupId: new CatalogGroupId({ value: groupId }),
          name,
          description,
        });
        await firstValueFrom(this.client.postByCatalogIdGroups(this.catalogId, command));
      } else {
        if (!this.groupId || !this.group()) {
          throw new Error('Die Gruppe ist nicht geladen. Bitte laden Sie die Seite erneut.');
        }
        const command = new UpdateCatalogGroupCommand({
          catalogId: new CatalogId({ value: this.catalogId }),
          catalogGroupId: new CatalogGroupId({ value: this.groupId }),
          name,
          description,
        });
        await firstValueFrom(this.client.putByCatalogIdGroupsByCatalogGroupId(this.catalogId, this.groupId, command));
        this.success.set('Die Gruppe wurde gespeichert.');
      }
      this.form.markAsPristine();
      if (this.isCreate()) {
        await this.router.navigate(['/catalogs']);
      }
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Die Gruppe konnte nicht gespeichert werden.'));
    } finally {
      this.loading.set(false);
    }
  }

  itemCount(): number {
    return this.group()?.items.length ?? 0;
  }

  hasItems(): boolean {
    return this.itemCount() > 0;
  }

  async deleteGroup(): Promise<void> {
    if (this.loading() || !this.catalogId || !this.groupId || !this.group() || !this.confirmingDelete() || this.hasItems()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.client.deleteByCatalogIdGroupsByCatalogGroupId(this.catalogId, this.groupId));
      this.form.markAsPristine();
      await this.router.navigate(['/catalogs']);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error, 'Die Gruppe konnte nicht gelöscht werden.'));
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
