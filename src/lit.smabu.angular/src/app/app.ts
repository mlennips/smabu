import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [
    MatButtonModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class App {
  readonly auth = inject(AuthService);

  async authorizeApi(): Promise<void> {
    try {
      await this.auth.authorizeApi();
    } catch {
      // AuthService exposes the authorization error to the shell.
    }
  }

  async signOut(): Promise<void> {
    try {
      await this.auth.logout();
    } catch {
      // AuthService exposes the sign-out error to the shell.
    }
  }
}
