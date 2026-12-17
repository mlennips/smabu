import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { AuthService } from '../../../core/auth/auth.service';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

export interface MicrosoftGraphProfile {
  displayName?: string;
  jobTitle?: string;
  mail?: string;
  businessPhones?: string[];
  officeLocation?: string;
}

@Component({
  selector: 'app-profile-page',
  imports: [MatButtonModule, MatCardModule, MatListModule, PageBody, PageLayout],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
})
export class ProfilePage implements OnInit {
  readonly profile = signal<MicrosoftGraphProfile | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  private readonly auth = inject(AuthService);

  async ngOnInit(): Promise<void> {
    await this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const token = await this.auth.acquireGraphToken();
      const response = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(`Microsoft-Profil konnte nicht geladen werden (${response.status}).`);
      }
      this.profile.set(await response.json() as MicrosoftGraphProfile);
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Das Microsoft-Profil konnte nicht geladen werden.');
    } finally {
      this.loading.set(false);
    }
  }
}
