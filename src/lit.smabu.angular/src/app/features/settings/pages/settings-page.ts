import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL, SmabuBackupsClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-settings-page',
  imports: [MatButtonModule, MatCardModule, MatDialogModule, MatIconModule, PageBody, PageLayout],
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  readonly creating = signal(false);
  readonly confirming = signal(false);
  readonly restoring = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  private readonly confirmation = viewChild.required<TemplateRef<unknown>>('confirmation');
  private readonly client = inject(SmabuBackupsClient);
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly dialog = inject(MatDialog);
  private readonly document = inject(DOCUMENT);

  async createBackup(): Promise<void> {
    if (this.creating() || this.confirming() || this.restoring()) return;
    this.creating.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      const backup = await firstValueFrom(this.client.get());
      const url = URL.createObjectURL(backup.data);
      const link = this.document.createElement('a');
      link.href = url;
      link.download = `smabu-backup-${new Date().toISOString().replaceAll(':', '-')}.json`;
      this.document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      this.success.set('Die Sicherung wurde zum Download bereitgestellt. Bitte speichern Sie die Datei an einem geschützten Ort.');
    } catch {
      this.error.set('Die Sicherung konnte nicht erstellt werden. Bitte prüfen Sie die Verbindung und Ihre API-Berechtigung und versuchen Sie es erneut.');
    } finally {
      this.creating.set(false);
    }
  }

  selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.item(0) ?? null);
    input.value = '';
  }

  async confirmRestore(): Promise<void> {
    const file = this.selectedFile();
    if (!file || this.creating() || this.confirming() || this.restoring()) return;
    this.confirming.set(true);
    let confirmed: boolean | undefined;
    try {
      confirmed = await firstValueFrom(this.dialog.open<unknown, unknown, boolean>(this.confirmation(), {
        ariaLabel: 'Wiederherstellung bestätigen',
        maxWidth: '36rem',
      }).afterClosed());
    } finally {
      this.confirming.set(false);
    }
    if (!confirmed || this.restoring()) return;

    this.restoring.set(true);
    this.error.set(null);
    this.success.set(null);
    try {
      // Upload the original bytes to preserve JSON numbers and fields without JavaScript reserialization.
      await firstValueFrom(this.http.post<void>(`${this.apiBaseUrl.replace(/\/$/, '')}/backups`, file, {
        headers: { 'Content-Type': 'application/json' },
      }));
      this.success.set('Die Sicherung wurde wiederhergestellt. Bitte laden Sie alle geöffneten Ansichten neu.');
      this.selectedFile.set(null);
    } catch (error) {
      const detail = error instanceof HttpErrorResponse && error.status === 400 && typeof error.error === 'string'
        ? ` ${error.error}` : '';
      this.error.set(`Die Wiederherstellung konnte nicht bestätigt werden.${detail} Prüfen Sie den Datenbestand, bevor Sie es erneut versuchen.`);
    } finally {
      this.restoring.set(false);
    }
  }
}
