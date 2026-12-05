import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../../core/auth/auth.service';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-login-page',
  imports: [MatButtonModule, MatCardModule, PageBody, PageLayout],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  readonly auth = inject(AuthService);
  readonly busy = signal(false);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  async signIn(): Promise<void> {
    this.busy.set(true);
    try {
      await this.auth.login();
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      const fallbackUrl = this.auth.isApiConfigured ? '/customers' : '/dashboard';
      await this.router.navigateByUrl(returnUrl?.startsWith('/') ? returnUrl : fallbackUrl);
    } catch {
      // AuthService exposes the sign-in error for the page to display.
    } finally {
      this.busy.set(false);
    }
  }
}
