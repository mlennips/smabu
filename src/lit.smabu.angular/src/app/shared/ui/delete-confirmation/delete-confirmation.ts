import { AfterViewInit, Component, EventEmitter, inject, Input, OnDestroy, Output, TemplateRef, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-delete-confirmation',
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './delete-confirmation.html',
  styleUrl: './delete-confirmation.scss',
})
export class DeleteConfirmation implements AfterViewInit, OnDestroy {
  private readonly dialog = inject(MatDialog);
  private dialogRef?: MatDialogRef<unknown>;
  private destroyed = false;
  private isBusy = false;
  @ViewChild('confirmation', { static: true }) private confirmation!: TemplateRef<unknown>;
  @Input() label = 'Löschen bestätigen';
  @Input() cancelLabel = 'Nicht löschen';
  @Output() readonly confirmed = new EventEmitter<void>();
  @Output() readonly cancelled = new EventEmitter<void>();

  @Input() set busy(value: boolean) {
    this.isBusy = value;
    if (this.dialogRef) this.dialogRef.disableClose = value;
  }

  get busy(): boolean {
    return this.isBusy;
  }

  ngAfterViewInit(): void {
    this.dialogRef = this.dialog.open(this.confirmation, {
      ariaLabel: this.label,
      autoFocus: 'first-tabbable',
      disableClose: this.busy,
      maxWidth: '32rem',
    });
    this.dialogRef.beforeClosed().subscribe(() => {
      if (!this.destroyed) this.cancelled.emit();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.dialogRef?.close();
  }

  confirm(): void {
    if (!this.busy) this.confirmed.emit();
  }

  cancel(): void {
    if (!this.busy) this.dialogRef?.close();
  }
}
