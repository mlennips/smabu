import { Component, model } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-list-search',
  imports: [MatFormFieldModule, MatInputModule],
  template: `
    <mat-form-field appearance="outline" class="smabu-list-search">
      <mat-label>Liste durchsuchen</mat-label>
      <input #searchInput matInput type="search" [value]="query()" (input)="query.set(searchInput.value)">
    </mat-form-field>
  `,
})
export class ListSearch {
  readonly query = model('');
}
