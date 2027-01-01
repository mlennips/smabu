import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AnnualFinancialStatementId, CreateAnnualFinancialStatementCommand, SmabuFinancialClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-annual-statement-create-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './annual-statement-create-page.html',
})
export class AnnualStatementCreatePage {
  readonly loading = signal(false);
  readonly created = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    fiscalYear: [new Date().getFullYear(), [Validators.required, Validators.min(new Date().getFullYear() - 2), Validators.max(new Date().getFullYear())]],
  });
  readonly currentYear = new Date().getFullYear();
  private readonly client = inject(SmabuFinancialClient);
  private readonly router = inject(Router);

  async save(): Promise<void> {
    if (this.loading() || this.created()) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.loading.set(true);
    try {
      const statementId = new AnnualFinancialStatementId({ value: globalThis.crypto.randomUUID() });
      await firstValueFrom(this.client.postAnnualstatements(new CreateAnnualFinancialStatementCommand({
        annualFinancialStatementId: statementId,
        fiscalYear: this.form.controls.fiscalYear.value,
      })));
      this.created.set(true);
      this.form.markAsPristine();
      const navigated = await this.router.navigate(['/annual-statements', statementId.value]);
      if (!navigated) this.error.set('Der Jahresabschluss wurde angelegt. Bitte öffnen Sie die Jahresabschlussübersicht über „Zur Übersicht“.');
    } catch (error: unknown) {
      this.error.set(this.created()
        ? 'Der Jahresabschluss wurde angelegt, aber die Detailseite konnte nicht geöffnet werden.'
        : error instanceof Error ? error.message : 'Der Jahresabschluss konnte nicht angelegt werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
