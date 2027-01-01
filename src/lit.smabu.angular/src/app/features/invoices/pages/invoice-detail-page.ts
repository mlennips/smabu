import { Component } from '@angular/core';
import { InvoiceEditorForm } from '../components/invoice-editor-form';

@Component({
  selector: 'app-invoice-detail-page',
  imports: [InvoiceEditorForm],
  template: '<app-invoice-editor-form />',
})
export class InvoiceDetailPage {}
