import { TestBed } from '@angular/core/testing';
import { InteractionRequiredAuthError, type AccountInfo } from '@azure/msal-browser';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService API access', () => {
  const account: AccountInfo = {
    homeAccountId: 'home',
    environment: 'login.microsoftonline.com',
    tenantId: 'tenant',
    username: 'owner@example.test',
    localAccountId: 'owner',
  };
  let auth: AuthService;
  let client: { acquireTokenSilent: ReturnType<typeof vi.fn>; acquireTokenPopup: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auth = TestBed.inject(AuthService);
    client = { acquireTokenSilent: vi.fn(), acquireTokenPopup: vi.fn() };
    Object.assign(auth, { client, msal: { InteractionRequiredAuthError } });
    auth.account.set(account);
  });

  it('uses the API scope and returns a silently acquired token', async () => {
    client.acquireTokenSilent.mockResolvedValue({ accessToken: 'api-token' });

    await expect(auth.acquireApiToken()).resolves.toBe('api-token');
    expect(client.acquireTokenSilent).toHaveBeenCalledWith({ account, scopes: [environment.auth.apiScope] });
    expect(auth.apiInteractionRequired()).toBe(false);
    expect(client.acquireTokenPopup).not.toHaveBeenCalled();
  });

  it('requires an explicit user action before requesting interactive consent', async () => {
    client.acquireTokenSilent.mockRejectedValue(new InteractionRequiredAuthError('interaction_required', 'test-correlation'));
    client.acquireTokenPopup.mockResolvedValue({ accessToken: 'api-token' });

    await expect(auth.acquireApiToken()).rejects.toThrow('API-Zugriff freigeben');
    expect(auth.apiInteractionRequired()).toBe(true);
    expect(client.acquireTokenPopup).not.toHaveBeenCalled();
    await auth.authorizeApi();
    expect(client.acquireTokenPopup).toHaveBeenCalledWith({ account, scopes: [environment.auth.apiScope] });
    expect(auth.apiInteractionRequired()).toBe(false);
  });

  it('keeps the interaction prompt and displays popup errors', async () => {
    auth.apiInteractionRequired.set(true);
    client.acquireTokenPopup.mockRejectedValue(new Error('Popup abgebrochen'));

    await expect(auth.authorizeApi()).rejects.toThrow('Popup abgebrochen');
    expect(auth.error()).toBe('Popup abgebrochen');
    expect(auth.apiInteractionRequired()).toBe(true);
  });

  it('does not mask other silent token failures as consent requests', async () => {
    client.acquireTokenSilent.mockRejectedValue(new Error('Netzwerkfehler'));

    await expect(auth.acquireApiToken()).rejects.toThrow('Netzwerkfehler');
    expect(auth.apiInteractionRequired()).toBe(false);
  });
});
