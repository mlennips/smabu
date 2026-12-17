import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SmabuFinancialClient } from '../../../api/generated/smabu-api-client';
import { AnnualStatementCreatePage } from './annual-statement-create-page';

describe('AnnualStatementCreatePage', () => {
  it('creates a statement and sends the fiscal year', async () => {
    const client = { postAnnualstatements: vi.fn().mockReturnValue(of(undefined)) };
    TestBed.configureTestingModule({
      imports: [AnnualStatementCreatePage],
      providers: [provideRouter([]), { provide: SmabuFinancialClient, useValue: client }],
    });
    const fixture = TestBed.createComponent(AnnualStatementCreatePage);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    page.form.controls.fiscalYear.setValue(new Date().getFullYear());
    page.form.markAsDirty();
    await page.save();

    expect(client.postAnnualstatements).toHaveBeenCalledWith(expect.objectContaining({ fiscalYear: new Date().getFullYear() }));
  });
});
