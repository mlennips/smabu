import { Component } from '@angular/core';
import { OrderEditorForm } from '../components/order-editor-form';

@Component({
  selector: 'app-order-detail-page',
  imports: [OrderEditorForm],
  template: '<app-order-editor-form />',
})
export class OrderDetailPage {}
