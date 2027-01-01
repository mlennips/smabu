import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { API_BASE_URL, FileResponse, SmabuBackupsClient } from '../../../api/generated/smabu-api-client';
import { routes } from '../../../app.routes';
import { authGuard } from '../../../core/auth/auth.guard';
import { AuthService } from '../../../core/auth/auth.service';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  const file: FileResponse = {
    data: new Blob(['{"formatVersion":1,"aggregates":[]}'], { type: 'application/json' }),
    status: 200,
    headers: {},
  };
  let client: { get: ReturnType<typeof vi.fn> };
  let downloads: { href: string; name: string; attached: boolean }[];

  beforeEach(() => {
    client = { get: vi.fn().mockReturnValue(of(file)) };
    downloads = [];
    TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://localhost:5100' },
        { provide: SmabuBackupsClient, useValue: client }],
    });
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = vi.fn().mockReturnValue('blob:backup-test');
      static override revokeObjectURL = vi.fn();
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ href: this.href, name: this.download, attached: this.isConnected });
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('warns about replacement and requires a file before restoring', async () => {
    const fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(element.querySelectorAll('button'));
    expect(element.textContent).toContain('Die Datei ist unverschlüsselt.');
    expect(element.textContent).toContain('Kunden- und Finanzdaten');
    expect(element.textContent).toContain('Extern verlinkte Dateien und Zugangsdaten sind nicht enthalten.');
    expect(element.textContent).toContain('Alle aktuellen Geschäftsdaten werden vollständig');
    expect(buttons.find((button) => button.textContent?.includes('Wiederherstellen'))?.disabled).toBe(true);
    expect(buttons.find((button) => button.textContent?.includes('Sicherung erstellen'))?.disabled).toBe(false);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('sends the original file only after explicit confirmation', async () => {
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const upload = new File(['{"formatVersion":1}'], 'backup.json', { type: 'application/json' });
    page.selectedFile.set(upload);
    const restore = page.confirmRestore();
    const dialog = TestBed.inject(MatDialog).openDialogs[0];
    await page.confirmRestore();
    expect(TestBed.inject(MatDialog).openDialogs).toHaveLength(1);
    expect(document.body.textContent).toContain('Alle aktuellen Geschäftsdaten');
    TestBed.inject(HttpTestingController).expectNone('http://localhost:5100/backups');
    dialog.close(true);
    await vi.waitFor(() => expect(page.restoring()).toBe(true));
    const request = TestBed.inject(HttpTestingController).expectOne('http://localhost:5100/backups');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBe(upload);
    request.flush(null, { status: 204, statusText: 'No Content' });
    await restore;
    expect(page.success()).toContain('wiederhergestellt');
    expect(page.selectedFile()).toBeNull();
  });

  it('does not send a cancelled restore', async () => {
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    fixture.componentInstance.selectedFile.set(new File(['{}'], 'backup.json'));
    const restore = fixture.componentInstance.confirmRestore();
    TestBed.inject(MatDialog).openDialogs[0].close(false);
    await restore;
    TestBed.inject(HttpTestingController).expectNone('http://localhost:5100/backups');
  });

  it('reports an invalid backup and permits retry with the selected file', async () => {
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const upload = new File(['{}'], 'backup.json');
    page.selectedFile.set(upload);
    const restore = page.confirmRestore();
    TestBed.inject(MatDialog).openDialogs[0].close(true);
    await vi.waitFor(() => expect(page.restoring()).toBe(true));
    TestBed.inject(HttpTestingController).expectOne('http://localhost:5100/backups')
      .flush('Ungültiges Sicherungsformat.', { status: 400, statusText: 'Bad Request' });
    await restore;
    expect(page.error()).toContain('Ungültiges Sicherungsformat.');
    expect(page.selectedFile()).toBe(upload);
    expect(page.restoring()).toBe(false);
  });

  it('clears the file input so the same file can be selected again', () => {
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('#backup-file') as HTMLInputElement;
    const upload = new File(['{}'], 'backup.json');
    Object.defineProperty(input, 'files', { configurable: true, value: { item: () => upload } });
    input.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.selectedFile()).toBe(upload);
    expect(input.value).toBe('');
  });

  it('offers the exact server blob as a JSON download and releases the temporary URL', async () => {
    vi.useFakeTimers();
    const page = TestBed.createComponent(SettingsPage).componentInstance;

    await page.createBackup();

    expect(client.get).toHaveBeenCalledOnce();
    expect(URL.createObjectURL).toHaveBeenCalledExactlyOnceWith(file.data);
    expect(downloads).toEqual([{ href: 'blob:backup-test', name: expect.stringMatching(/^smabu-backup-.*\.json$/), attached: true }]);
    expect(document.querySelector('a[download^="smabu-backup-"]')).toBeNull();
    expect(page.success()).toContain('zum Download bereitgestellt');
    expect(page.error()).toBeNull();
    expect(page.creating()).toBe(false);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:backup-test');
  });

  it('disables the action and suppresses duplicate requests while the export is pending', async () => {
    const pending = new Subject<FileResponse>();
    client.get.mockReturnValue(pending);
    const fixture = TestBed.createComponent(SettingsPage);
    const page = fixture.componentInstance;
    const exportPromise = page.createBackup();
    await page.createBackup();
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button[aria-busy]') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.textContent).toContain('Sicherung wird erstellt');
    expect(client.get).toHaveBeenCalledOnce();

    pending.next(file);
    pending.complete();
    await exportPromise;
    expect(page.creating()).toBe(false);
  });

  it('shows a visible error, retains the form and permits a successful retry', async () => {
    client.get.mockReturnValueOnce(throwError(() => new Error('HTTP 503')));
    const fixture = TestBed.createComponent(SettingsPage);
    const page = fixture.componentInstance;

    await page.createBackup();
    fixture.detectChanges();

    expect(page.success()).toBeNull();
    expect(page.creating()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Die Sicherung konnte nicht erstellt werden.');
    expect(fixture.nativeElement.querySelector('button[aria-busy]')).not.toBeNull();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(downloads).toEqual([]);

    await page.createBackup();
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(page.error()).toBeNull();
    expect(page.success()).toContain('zum Download bereitgestellt');
  });

  it('cleans up and reports an error if starting the browser download fails', async () => {
    vi.useFakeTimers();
    vi.mocked(HTMLAnchorElement.prototype.click).mockImplementation(() => { throw new Error('Download blocked'); });
    const page = TestBed.createComponent(SettingsPage).componentInstance;

    await page.createBackup();

    expect(page.error()).toContain('Die Sicherung konnte nicht erstellt werden.');
    expect(page.success()).toBeNull();
    expect(document.querySelector('a[download^="smabu-backup-"]')).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:backup-test');
  });

  it('protects the lazy settings route and redirects signed-out access to login', () => {
    const route = routes.find((candidate) => candidate.path === 'settings');
    expect(route?.canActivate).toContain(authGuard);
    expect(route?.loadComponent).toBeTypeOf('function');
    const login = {};
    const router = { createUrlTree: vi.fn().mockReturnValue(login) };
    TestBed.configureTestingModule({ providers: [
      { provide: AuthService, useValue: { isAuthenticated: () => false } },
      { provide: Router, useValue: router },
    ] });
    const result = TestBed.runInInjectionContext(() => authGuard(new ActivatedRouteSnapshot(), { url: '/settings' } as RouterStateSnapshot));
    expect(result).toBe(login);
    expect(router.createUrlTree).toHaveBeenCalledExactlyOnceWith(['/login'], { queryParams: { returnUrl: '/settings' } });
  });
});
