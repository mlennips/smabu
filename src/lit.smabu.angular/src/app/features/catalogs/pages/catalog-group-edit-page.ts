import { Component } from '@angular/core';
import { CatalogGroupEditorForm } from '../components/catalog-group-editor-form';

@Component({
  selector: 'app-catalog-group-edit-page',
  imports: [CatalogGroupEditorForm],
  template: '<app-catalog-group-editor-form mode="edit" />',
})
export class CatalogGroupEditPage {}
