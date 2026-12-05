import { Component } from '@angular/core';
import { CustomerEditorForm } from '../components/customer-editor-form';

@Component({
  selector: 'app-customer-edit-page',
  imports: [CustomerEditorForm],
  template: '<app-customer-editor-form mode="edit" />',
})
export class CustomerEditPage {}
