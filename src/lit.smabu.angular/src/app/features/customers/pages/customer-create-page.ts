import { Component } from '@angular/core';
import { CustomerEditorForm } from '../components/customer-editor-form';

@Component({
  selector: 'app-customer-create-page',
  imports: [CustomerEditorForm],
  template: '<app-customer-editor-form mode="create" />',
})
export class CustomerCreatePage {}
