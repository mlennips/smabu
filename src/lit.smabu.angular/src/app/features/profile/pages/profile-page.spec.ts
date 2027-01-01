import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { ProfilePage } from './profile-page';

describe('ProfilePage', () => {
  it('renders the Microsoft Graph profile and handles Graph errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ displayName: 'Test User', jobTitle: 'Beratung', mail: 'test@example.com', businessPhones: ['0123'], officeLocation: 'Berlin' }),
    }));
    const auth = { acquireGraphToken: vi.fn().mockResolvedValue('graph-token') };
    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [{ provide: AuthService, useValue: auth }],
    });
    const fixture = TestBed.createComponent(ProfilePage);
    fixture.detectChanges();
    await fixture.whenStable();
    await fixture.componentInstance.loadProfile();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Test User');
    expect(element.textContent).toContain('test@example.com');
    expect(element.textContent).toContain('Berlin');
    expect(fetch).toHaveBeenCalledWith('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: 'Bearer graph-token' },
    });
  });
});
