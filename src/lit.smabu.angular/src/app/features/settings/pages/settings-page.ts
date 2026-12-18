import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { SmabuBackupsClient } from '../../../api/generated/smabu-api-client';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-settings-page',
  imports: [MatButtonModule, MatCardModule, MatIconModule, PageBody, PageLayout],
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  readonly creating = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  private readonly client = inject(SmabuBackupsClient);
  private readonly document = inject(DOCUMENT);

  async createBackup(): Promise<void> {
    if (this.creating()) return;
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
}
