import { Component } from '@angular/core';
import { CatalogItemEditorForm } from '../components/catalog-item-editor-form';

@Component({
  selector: 'app-catalog-item-create-page',
  imports: [CatalogItemEditorForm],
  template: '<app-catalog-item-editor-form mode="create" />',
})
export class CatalogItemCreatePage {}
