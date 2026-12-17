import { Component } from '@angular/core';
import { OfferEditorForm } from '../components/offer-editor-form';

@Component({
  selector: 'app-offer-detail-page',
  imports: [OfferEditorForm],
  template: '<app-offer-editor-form />',
})
export class OfferDetailPage {}
