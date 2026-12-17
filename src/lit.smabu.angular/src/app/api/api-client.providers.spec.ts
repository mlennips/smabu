import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiAuthInterceptor } from '../core/auth/api-auth.interceptor';
import { AuthService } from '../core/auth/auth.service';
import { environment } from '../environments/environment';
import { provideSmabuApiClients } from './api-client.providers';
import { SmabuCustomersClient, SmabuInvoicesClient, SmabuOffersClient, SmabuOrdersClient } from './generated/smabu-api-client';

describe('API client configuration', () => {
  it('sends generated client requests to the configured API with the access token', async () => {
    const auth = {
      isAuthenticated: vi.fn().mockReturnValue(true),
      acquireApiToken: vi.fn().mockResolvedValue('test-api-access-token'),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiAuthInterceptor])),
        provideHttpClientTesting(),
        provideSmabuApiClients(),
        { provide: AuthService, useValue: auth },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const calls = [
      { path: '/orders', result: firstValueFrom(TestBed.inject(SmabuOrdersClient).get()) },
      { path: '/customers', result: firstValueFrom(TestBed.inject(SmabuCustomersClient).get()) },
      { path: '/offers', result: firstValueFrom(TestBed.inject(SmabuOffersClient).get()) },
      { path: '/invoices', result: firstValueFrom(TestBed.inject(SmabuInvoicesClient).get()) },
    ];

    for (const call of calls) {
      await vi.waitFor(() => {
        const request = http.expectOne(`${environment.apiBaseUrl}${call.path}`);
        expect(request.request.headers.get('Authorization')).toBe(`Bearer ${'test-api-access-token'}`);
        request.flush(new Blob(['[]'], { type: 'application/json' }));
      });
      expect(await call.result).toEqual([]);
    }
    expect(auth.acquireApiToken).toHaveBeenCalledTimes(calls.length);
    http.verify();
  });
});
