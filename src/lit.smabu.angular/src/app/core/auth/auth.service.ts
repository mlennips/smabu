import { Injectable, signal } from '@angular/core';
import type { AccountInfo, AuthenticationResult, PublicClientApplication } from '@azure/msal-browser';
import { environment } from '../../environments/environment';

type MsalBrowserModule = typeof import('@azure/msal-browser');

export type AuthState = 'initializing' | 'unconfigured' | 'signedOut' | 'signedIn' | 'error';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly state = signal<AuthState>('initializing');
  readonly account = signal<AccountInfo | null>(null);
  readonly error = signal<string | null>(null);
  readonly apiInteractionRequired = signal(false);

  private client: PublicClientApplication | null = null;
  private msal: MsalBrowserModule | null = null;

  get isConfigured(): boolean {
    return Boolean(environment.auth.clientId);
  }

  get isApiConfigured(): boolean {
    return Boolean(environment.auth.apiScope);
  }

  isAuthenticated(): boolean {
    return this.state() === 'signedIn' && this.account() !== null;
  }

  async initialize(): Promise<void> {
    if (!this.isConfigured) {
      this.state.set('unconfigured');
      return;
    }

    try {
      this.msal = await import('@azure/msal-browser');
      const redirectUri = new URL('/', globalThis.location.origin).toString();
      this.client = new this.msal.PublicClientApplication({
        auth: {
          clientId: environment.auth.clientId,
          authority: environment.auth.authority,
          redirectUri,
          postLogoutRedirectUri: redirectUri,
        },
        cache: { cacheLocation: this.msal.BrowserCacheLocation.SessionStorage },
      });
      await this.client.initialize();
      const redirectResult = await this.client.handleRedirectPromise();
      this.setActiveAccount(redirectResult?.account ?? this.client.getActiveAccount() ?? this.client.getAllAccounts()[0] ?? null);
      this.state.set(this.account() ? 'signedIn' : 'signedOut');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error));
      this.state.set('error');
    }
  }

  async login(): Promise<void> {
    const client = this.requireClient();
    this.error.set(null);

    try {
      const result = await client.loginPopup({
        scopes: [...environment.auth.loginScopes],
      });
      this.acceptAuthenticationResult(result);
      this.state.set('signedIn');
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error));
      throw error;
    }
  }

  async logout(): Promise<void> {
    const client = this.requireClient();
    try {
      await client.logoutPopup({ account: this.account() ?? undefined });
      this.account.set(null);
      this.state.set('signedOut');
      this.error.set(null);
      this.apiInteractionRequired.set(false);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error));
      throw error;
    }
  }

  async acquireApiToken(): Promise<string> {
    if (!this.isApiConfigured) {
      throw new Error('Der API-Scope fehlt. Tragen Sie den in Entra freigegebenen API-Scope in environment.auth.apiScope ein.');
    }
    const client = this.requireClient();
    const account = this.account();
    if (!account) {
      throw new Error('Bitte melden Sie sich an, bevor Sie die API verwenden.');
    }

    try {
      const result = await client.acquireTokenSilent({
        account,
        scopes: [environment.auth.apiScope],
      });
      this.apiInteractionRequired.set(false);
      return result.accessToken;
    } catch (error: unknown) {
      if (this.msal && error instanceof this.msal.InteractionRequiredAuthError) {
        this.apiInteractionRequired.set(true);
        throw new Error('Für den API-Zugriff ist eine Anmeldung oder Zustimmung erforderlich. Bitte oben „API-Zugriff freigeben“ wählen und danach die Aktion erneut ausführen.', { cause: error });
      }
      throw error;
    }
  }

  async acquireGraphToken(): Promise<string> {
    const client = this.requireClient();
    const account = this.account();
    if (!account) {
      throw new Error('Bitte melden Sie sich an, bevor Sie das Microsoft-Profil laden.');
    }
    const result = await client.acquireTokenSilent({ account, scopes: [...environment.auth.loginScopes] });
    return result.accessToken;
  }

  async authorizeApi(): Promise<void> {
    const client = this.requireClient();
    const account = this.account();
    if (!account || !this.isApiConfigured) {
      throw new Error('Für den API-Zugriff sind eine Anmeldung und ein API-Scope erforderlich.');
    }

    this.error.set(null);
    try {
      await client.acquireTokenPopup({ account, scopes: [environment.auth.apiScope] });
      this.apiInteractionRequired.set(false);
    } catch (error: unknown) {
      this.error.set(this.errorMessage(error));
      throw error;
    }
  }

  private requireClient(): PublicClientApplication {
    if (!this.client) {
      throw new Error('Die Microsoft-Anmeldung ist nicht konfiguriert oder konnte nicht initialisiert werden.');
    }
    return this.client;
  }

  private acceptAuthenticationResult(result: AuthenticationResult): void {
    this.setActiveAccount(result.account);
  }

  private setActiveAccount(account: AccountInfo | null): void {
    this.account.set(account);
    if (account) {
      this.client?.setActiveAccount(account);
    }
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Bei der Microsoft-Anmeldung ist ein unerwarteter Fehler aufgetreten.';
  }
}
