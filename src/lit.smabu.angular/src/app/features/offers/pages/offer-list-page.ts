import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OfferDTO, SmabuOffersClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';
import { ListSearch } from '../../../shared/ui/list-search/list-search';
import { ListFilter, listDate, listNumber } from '../../../shared/ui/list-search/list-filter';

@Component({
  selector: 'app-offer-list-page',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatTableModule, RouterLink, PageBody, PageLayout, ListSearch, ListFilter],
  templateUrl: './offer-list-page.html',
})
export class OfferListPage implements OnInit {
  readonly columns = ['number', 'createdAt', 'customer', 'amount'];
  readonly offers = signal<OfferDTO[]>([]);
  readonly search = signal('');
  readonly searchFields = (offer: OfferDTO) => [offer.number?.value, listDate(offer.createdAt), offer.customer?.name, listNumber(offer.amount), offer.currency?.isoCode];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly client = inject(SmabuOffersClient);

  async ngOnInit(): Promise<void> {
    await this.loadOffers();
  }

  async loadOffers(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.offers.set(await firstValueFrom(this.client.get()));
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Die Angebote konnten nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
