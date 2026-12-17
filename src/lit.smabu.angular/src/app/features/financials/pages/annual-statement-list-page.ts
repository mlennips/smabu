import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AnnualFinancialStatementDTO, SmabuFinancialClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { ListSearch } from '../../../shared/ui/list-search/list-search';
import { ListFilter, listNumber } from '../../../shared/ui/list-search/list-filter';

@Component({
  selector: 'app-annual-statement-list-page',
  imports: [DecimalPipe, MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout, ListSearch, ListFilter],
  templateUrl: './annual-statement-list-page.html',
})
export class AnnualStatementListPage implements OnInit {
  readonly columns = ['year', 'status', 'income', 'expenditure', 'net'];
  readonly statements = signal<AnnualFinancialStatementDTO[]>([]);
  readonly search = signal('');
  readonly searchFields = (statement: AnnualFinancialStatementDTO) => [statement.fiscalYear, statement.status?.value === 'Completed' ? 'Abgeschlossen' : 'Offen', listNumber(statement.totalIncome), listNumber(statement.totalExpenditure), listNumber(statement.netIncome), statement.currency?.isoCode];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuFinancialClient);

  async ngOnInit(): Promise<void> {
    await this.loadStatements();
  }

  async loadStatements(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const statements = await firstValueFrom(this.client.getAnnualstatements());
      this.statements.set(statements.sort((a, b) => b.fiscalYear - a.fiscalYear));
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Jahresabschlüsse konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
