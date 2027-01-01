import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import {
  AnnualFinancialStatementDTO, FinancialCategory, FinancialTransaction, PaymentId,
  SmabuCommonClient, SmabuFinancialClient, SmabuPaymentsClient, UpdateAnnualFinancialStatementCommand,
} from '../../../api/generated/smabu-api-client';
import { DeleteConfirmation } from '../../../shared/ui/delete-confirmation/delete-confirmation';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { UnsavedChangesDirective } from '../../../shared/ui/unsaved-changes';

@Component({
  selector: 'app-annual-statement-detail-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink, DeleteConfirmation, PageBody, PageLayout, UnsavedChangesDirective],
  templateUrl: './annual-statement-detail-page.html',
  styleUrl: './annual-statement-detail-page.scss',
})
export class AnnualStatementDetailPage implements OnInit {
  readonly statement = signal<AnnualFinancialStatementDTO | null>(null);
  readonly incomeCategories = signal<FinancialCategory[]>([]);
  readonly expenditureCategories = signal<FinancialCategory[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmingDelete = signal(false);
  readonly newPaymentCount = signal(0);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.group({
    incomes: this.fb.array([]),
    expenditures: this.fb.array([]),
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly financialClient = inject(SmabuFinancialClient);
  private readonly commonClient = inject(SmabuCommonClient);
  private readonly paymentsClient = inject(SmabuPaymentsClient);
  private statementId: string | null = null;

  get incomes(): FormArray { return this.form.controls.incomes as FormArray; }
  get expenditures(): FormArray { return this.form.controls.expenditures as FormArray; }

  async ngOnInit(): Promise<void> {
    this.statementId = this.route.snapshot.paramMap.get('statementId');
    if (!this.statementId) {
      this.error.set('Die Jahresabschluss-ID fehlt. Bitte öffnen Sie die Seite erneut.');
      this.loading.set(false);
      return;
    }
    await this.loadStatement();
  }

  async loadStatement(): Promise<void> {
    if (!this.statementId) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      const [statement, enums] = await Promise.all([
        firstValueFrom(this.financialClient.getAnnualstatementsByAnnualFinancialStatementId(this.statementId)),
        firstValueFrom(this.commonClient.getEnums()),
      ]);
      this.statement.set(statement);
      this.incomeCategories.set(enums.financialCategoryIncomes);
      this.expenditureCategories.set(enums.financialCategoryExpenditures);
      this.incomes.clear();
      this.expenditures.clear();
      statement.incomes.forEach((transaction) => this.incomes.push(this.createTransactionGroup(transaction)));
      statement.expenditures.forEach((transaction) => this.expenditures.push(this.createTransactionGroup(transaction)));
      this.form.markAsPristine();
      this.loaded.set(true);
      await this.refreshNewPaymentCount();
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Der Jahresabschluss konnte nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async refreshNewPaymentCount(): Promise<void> {
    const statement = this.statement();
    if (!statement || statement.status?.value === 'Completed') {
      this.newPaymentCount.set(0);
      return;
    }

    try {
      const payments = await firstValueFrom(this.paymentsClient.get());
      const importedIds = new Set(statement.incomes.map((income) => income.paymentId?.value).filter((id): id is string => Boolean(id)));
      const count = payments.filter((payment) =>
        payment.direction?.value === 'Incoming'
        && payment.status?.value === 'Paid'
        && this.getFiscalYear(payment.accountingDate) === statement.fiscalYear
        && payment.id?.value
        && !importedIds.has(payment.id.value)
      ).length;
      this.newPaymentCount.set(count);
    } catch {
      this.newPaymentCount.set(0);
      this.error.set('Neue Zahlungen konnten nicht ermittelt werden. Bitte aktualisieren Sie die Seite.');
    }
  }

  isCompleted(): boolean {
    return this.statement()?.status?.value === 'Completed';
  }

  addIncome(): void {
    if (this.isCompleted()) return;
    this.incomes.push(this.createTransactionGroup(new FinancialTransaction({
      date: this.periodStart(), amount: 0, description: '', category: new FinancialCategory({ value: this.incomeCategories()[0]?.value }), isImported: false,
    })));
  }

  addExpenditure(): void {
    if (this.isCompleted()) return;
    this.expenditures.push(this.createTransactionGroup(new FinancialTransaction({
      date: this.periodStart(), amount: 0, description: '', category: new FinancialCategory({ value: this.expenditureCategories()[0]?.value }), isImported: false,
    })));
  }

  removeTransaction(array: FormArray, index: number): void {
    if (this.isCompleted()) return;
    const control = array.at(index);
    if (control.get('isImported')?.value) return;
    array.removeAt(index);
  }

  async importTransactions(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.statementId || this.isCompleted()) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      await firstValueFrom(this.financialClient.putAnnualstatementsByAnnualFinancialStatementIdImporttransactions(this.statementId));
      await this.loadStatement();
      this.success.set('Zahlungen wurden importiert.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Zahlungen konnten nicht importiert werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.statementId || !this.statement() || this.isCompleted()) return;
    this.error.set(null);
    this.success.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.loading.set(true);
    try {
      await firstValueFrom(this.financialClient.putAnnualstatementsByAnnualFinancialStatementId(this.statementId, new UpdateAnnualFinancialStatementCommand({
        annualFinancialStatementId: this.statement()!.id,
        incomes: this.buildTransactions(this.incomes, this.incomeCategories()),
        expenditures: this.buildTransactions(this.expenditures, this.expenditureCategories()),
      })));
      this.form.markAsPristine();
      await this.loadStatement();
      this.success.set('Jahresabschluss wurde gespeichert.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Der Jahresabschluss konnte nicht gespeichert werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async complete(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.statementId || this.isCompleted()) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      await firstValueFrom(this.financialClient.putAnnualstatementsByAnnualFinancialStatementIdComplete(this.statementId));
      await this.loadStatement();
      this.success.set('Jahresabschluss wurde abgeschlossen.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Der Jahresabschluss konnte nicht abgeschlossen werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async reopen(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.statementId || !this.isCompleted()) return;
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      await firstValueFrom(this.financialClient.putAnnualstatementsByAnnualFinancialStatementIdReopen(this.statementId));
      await this.loadStatement();
      this.success.set('Jahresabschluss wurde wieder geöffnet.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Der Jahresabschluss konnte nicht wieder geöffnet werden.');
    } finally {
      this.loading.set(false);
    }
  }

  async deleteStatement(): Promise<void> {
    if (this.loading() || !this.loaded() || !this.statementId || !this.confirmingDelete()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.financialClient.deleteAnnualstatementsByAnnualFinancialStatementId(this.statementId));
      await this.router.navigate(['/annual-statements']);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Der Jahresabschluss konnte nicht gelöscht werden.');
    } finally {
      this.loading.set(false);
      this.confirmingDelete.set(false);
    }
  }

  exportCsv(): void {
    const statement = this.statement();
    if (!statement) return;
    const rows = [
      ['Type', 'Date', 'Description', 'Category', 'Amount'],
      ...statement.incomes.map((item) => ['Income', this.toDateInput(item.date), item.description, item.category?.value ?? '', item.amount.toFixed(2).replace('.', ',')]),
      ...statement.expenditures.map((item) => ['Expenditure', this.toDateInput(item.date), item.description, item.category?.value ?? '', item.amount.toFixed(2).replace('.', ',')]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    const periodFrom = statement.period.from ? this.toDateInput(statement.period.from) : '';
    const periodTo = statement.period.to ? this.toDateInput(statement.period.to) : '';
    anchor.download = `AnnualFinancialStatement_${statement.fiscalYear}_${periodFrom}_${periodTo}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private createTransactionGroup(transaction: FinancialTransaction) {
    const group = this.fb.group({
      date: [this.toDateInput(transaction.date), Validators.required],
      description: [transaction.description ?? '', Validators.required],
      category: [transaction.category?.value ?? '', Validators.required],
      amount: [transaction.amount ?? 0, [Validators.required, Validators.min(0.01)]],
      isImported: [transaction.isImported ?? false],
      paymentId: [transaction.paymentId],
    });
    if (transaction.isImported) group.disable();
    return group;
  }

  private buildTransactions(array: FormArray, categories: FinancialCategory[]): FinancialTransaction[] {
    return array.getRawValue().map((value: {
      date: string;
      description: string;
      category: string;
      amount: number;
      isImported: boolean;
      paymentId: unknown;
    }) => new FinancialTransaction({
      date: this.fromDateInput(value.date),
      amount: Number(value.amount),
      description: value.description.trim(),
      category: categories.find((category) => category.value === value.category) ?? new FinancialCategory({ value: value.category }),
      paymentId: value.paymentId as PaymentId | undefined,
      isImported: value.isImported,
    }));
  }

  private getFiscalYear(accountingDate: Date | undefined): number | undefined {
    const value = accountingDate as unknown;
    if (value instanceof Date) return value.getUTCFullYear();
    if (typeof value === 'string') {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? undefined : date.getUTCFullYear();
    }
    return undefined;
  }

  private periodStart(): Date {
    const from = this.statement()?.period?.from;
    return from instanceof Date ? from : new Date(`${this.statement()?.period?.from?.toString().slice(0, 10) ?? new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  }

  private toDateInput(value: Date): string {
    return value instanceof Date ? value.toISOString().slice(0, 10) : '';
  }

  private fromDateInput(value: string): Date {
    return new Date(`${value}T00:00:00Z`);
  }
}
