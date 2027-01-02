import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { apiAuthInterceptor } from './api-auth.interceptor';
import { API_BASE_URL } from '../../api/generated/smabu-api-client';

describe('apiAuthInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let auth: { isAuthenticated: ReturnType<typeof vi.fn>; acquireApiToken: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auth = {
      isAuthenticated: vi.fn().mockReturnValue(true),
      acquireApiToken: vi.fn().mockResolvedValue('test-api-access-token'),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiAuthInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: API_BASE_URL, useValue: 'http://localhost:5100' },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('adds an API access token to requests sent to the configured API', async () => {
    const response = firstValueFrom(http.get<unknown[]>('http://localhost:5100/customers'));
    let request!: TestRequest;
    await vi.waitFor(() => {
      request = httpTesting.expectOne('http://localhost:5100/customers');
    });

    expect(request.request.headers.get('Authorization')).toBe('Bearer test-api-access-token');
    expect(auth.acquireApiToken).toHaveBeenCalledOnce();
    request.flush([]);
    expect(await response).toEqual([]);
  });

  it('does not request or attach an API token for other origins', () => {
    auth.isAuthenticated.mockReturnValue(false);
    http.get('https://example.test/profile').subscribe();
    const request = httpTesting.expectOne('https://example.test/profile');

    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(auth.acquireApiToken).not.toHaveBeenCalled();
    request.flush({});
  });
});
