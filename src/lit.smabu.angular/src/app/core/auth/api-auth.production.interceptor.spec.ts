import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { apiAuthInterceptor } from './api-auth.interceptor';
import { API_BASE_URL } from '../../api/generated/smabu-api-client';

describe('apiAuthInterceptor with production API prefix', () => {
  it('authenticates API calls but not same-origin pages or other origins', async () => {
    const auth = { isAuthenticated: vi.fn().mockReturnValue(true), acquireApiToken: vi.fn().mockResolvedValue('token') };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiAuthInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: API_BASE_URL, useValue: `${globalThis.location.origin}/api` },
      ],
    });
    const http = TestBed.inject(HttpClient);
    const testing = TestBed.inject(HttpTestingController);
    const response = firstValueFrom(http.get(`${globalThis.location.origin}/api/customers`));
    await vi.waitFor(() => expect(auth.acquireApiToken).toHaveBeenCalledOnce());
    const api = testing.expectOne(`${globalThis.location.origin}/api/customers`);
    expect(api.request.headers.get('Authorization')).toBe('Bearer token');
    api.flush({});
    await response;

    http.get(`${globalThis.location.origin}/apiary`).subscribe();
    expect(testing.expectOne(`${globalThis.location.origin}/apiary`).request.headers.has('Authorization')).toBe(false);
    http.get('https://other.example/api/customers').subscribe();
    expect(testing.expectOne('https://other.example/api/customers').request.headers.has('Authorization')).toBe(false);
    expect(auth.acquireApiToken).toHaveBeenCalledOnce();
    testing.verify();
  });
});
