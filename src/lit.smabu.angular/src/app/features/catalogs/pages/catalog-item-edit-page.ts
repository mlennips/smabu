import { Component } from '@angular/core';
import { CatalogItemEditorForm } from '../components/catalog-item-editor-form';

@Component({
  selector: 'app-catalog-item-edit-page',
  imports: [CatalogItemEditorForm],
  template: '<app-catalog-item-editor-form mode="edit" />',
})
export class CatalogItemEditPage {}
