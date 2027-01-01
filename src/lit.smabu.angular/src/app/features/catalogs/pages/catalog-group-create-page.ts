import { Component } from '@angular/core';
import { CatalogGroupEditorForm } from '../components/catalog-group-editor-form';

@Component({
  selector: 'app-catalog-group-create-page',
  imports: [CatalogGroupEditorForm],
  template: '<app-catalog-group-editor-form mode="create" />',
})
export class CatalogGroupCreatePage {}
