import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatSidenav } from '@angular/material/sidenav';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';

@Component({ template: '' })
class TestPage {}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('renders the navigation shell and dashboard route', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('mat-sidenav')?.getAttribute('aria-label')).toBe('Anwendungsnavigation');
    expect(root.querySelector('mat-toolbar')?.textContent).toContain('smabu');
    expect(root.querySelector('mat-nav-list a[href="/dashboard"]')?.getAttribute('aria-current')).toBe('page');
    expect(root.querySelector('mat-nav-list a[href="/customers"] mat-icon')?.textContent?.trim()).toBe('groups');
    expect(root.querySelector('mat-nav-list svg')).toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Willkommen bei smabu');
    expect(root.querySelector('mat-toolbar a[href="/settings"]')).toBeNull();
  });

  it('navigates to project information', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/project-info');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Projektinfo');
    expect(element.textContent).toContain('Authentifizierung mit Microsoft Entra');
    expect(element.textContent).not.toContain('React');
  });
});

describe('responsive navigation', () => {
  it('switches between a permanent desktop sidebar and a dismissible mobile drawer', async () => {
    const viewport = new BehaviorSubject<BreakpointState>({ matches: true, breakpoints: {} });
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), { provide: BreakpointObserver, useValue: { observe: () => viewport } }],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const sidenav = fixture.debugElement.query(By.directive(MatSidenav)).componentInstance as MatSidenav;
    expect(sidenav.mode).toBe('side');
    expect(sidenav.opened).toBe(true);
    expect(element.querySelector('[aria-controls="app-navigation"]')).toBeNull();
    expect(element.querySelector('mat-toolbar .brand')).toBeNull();
    expect(element.querySelector('mat-sidenav .navigation-brand')?.textContent).toContain('smabu');

    viewport.next({ matches: false, breakpoints: {} });
    fixture.detectChanges();
    expect(sidenav.mode).toBe('over');
    expect(sidenav.opened).toBe(false);
    expect(element.querySelector('mat-toolbar .brand')?.textContent).toContain('smabu');
    const toggle = element.querySelector<HTMLButtonElement>('[aria-controls="app-navigation"]');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    toggle?.click();
    fixture.detectChanges();
    expect(sidenav.opened).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    element.querySelector<HTMLAnchorElement>('mat-nav-list a[href="/project-info"]')?.click();
    fixture.detectChanges();
    expect(sidenav.opened).toBe(false);
    await fixture.whenStable();
    viewport.next({ matches: true, breakpoints: {} });
    fixture.detectChanges();
    expect(sidenav.mode).toBe('side');
    expect(sidenav.opened).toBe(true);
  });

  it('marks only the sales link active and exposes sign out', async () => {
    const auth = { isAuthenticated: () => true, account: () => ({ name: 'Test' }), apiInteractionRequired: () => false, error: () => null, logout: vi.fn().mockResolvedValue(undefined) };
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: 'dashboard', component: TestPage }, { path: 'sales-dashboard', component: TestPage }]),
        { provide: AuthService, useValue: auth },
      ],
    });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/sales-dashboard');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('a[href="/dashboard"][aria-current="page"]')).toBeNull();
    expect(element.querySelector('a[href="/sales-dashboard"][aria-current="page"]')).not.toBeNull();
    const settings = element.querySelector('mat-toolbar a[href="/settings"]');
    expect(settings?.getAttribute('aria-label')).toBe('Einstellungen');
    expect(settings?.querySelector('mat-icon')?.textContent?.trim()).toBe('settings');
    element.querySelector<HTMLButtonElement>('button[aria-label="Abmelden"]')?.click();
    expect(auth.logout).toHaveBeenCalledOnce();
  });
});
