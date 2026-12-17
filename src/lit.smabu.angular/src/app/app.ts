import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    MatTooltipModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class App {
  readonly auth = inject(AuthService);
  readonly desktop = toSignal(
    inject(BreakpointObserver).observe('(min-width: 64rem)').pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  readonly mobileNavigationOpen = signal(false);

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
