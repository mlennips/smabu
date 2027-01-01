import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { PageBody, PageLayout } from './page-layout';

@Component({ selector: 'app-body-probe', template: 'Body content' })
class BodyProbe {
  static created = 0;
  constructor() {
    BodyProbe.created++;
  }
}

@Component({
  imports: [PageBody, PageLayout, BodyProbe, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submissions = submissions + 1">
      <app-page-layout
        title="Testseite"
        eyebrow="Katalog"
        eyebrowLink="/catalogs"
        subtitle="Beschreibung"
        [isLoading]="loading()"
        loadingMessage="Testdaten werden geladen"
        [retainBodyWhileLoading]="retain()"
        [error]="error()"
        [hideBodyOnError]="hideOnError()"
        [success]="success()"
        [info]="info()"
        [isEmpty]="empty()"
        emptyMessage="Keine Testdaten"
      >
        <span pageHeader>Zusätzlicher Header</span>
        <ng-container pageHeaderActions><button type="button">Aktualisieren</button></ng-container>
        <ng-template appPageBody
          ><app-body-probe /><input aria-label="Name" formControlName="name"
        /></ng-template>
        <ng-container pageFooterStart><button type="button">Löschen</button></ng-container>
        <ng-container pageFooterActions><button type="submit">Speichern</button></ng-container>
        <span pageFooter>Zusätzlicher Footer</span>
      </app-page-layout>
    </form>
  `,
})
class LayoutHost {
  readonly loading = signal(false);
  readonly retain = signal(false);
  readonly error = signal<string | null>(null);
  readonly hideOnError = signal(true);
  readonly success = signal<string | null>(null);
  readonly info = signal<string | null>(null);
  readonly empty = signal(false);
  readonly form = new FormGroup({ name: new FormControl('Initial', { nonNullable: true }) });
  submissions = 0;
}

@Component({
  imports: [PageBody, PageLayout],
  template: `<app-page-layout title="Test" [isLoading]="loading()" [isEmpty]="empty()">
    <ng-template appPageBody>Inhalt</ng-template>
  </app-page-layout>`,
})
class DefaultMessagesHost {
  readonly loading = signal(true);
  readonly empty = signal(false);
}

describe('PageLayout', () => {
  beforeEach(() => {
    BodyProbe.created = 0;
    TestBed.configureTestingModule({ imports: [LayoutHost, DefaultMessagesHost], providers: [provideRouter([])] });
  });

  it('uses shared defaults for loading and empty states', () => {
    const fixture = TestBed.createComponent(DefaultMessagesHost);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe('Bitte warten');
    fixture.componentInstance.loading.set(false);
    fixture.componentInstance.empty.set(true);
    fixture.detectChanges();
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe('Keine Daten vorhanden.');
  });

  it('renders the common header, body, footer and their action slots', () => {
    const fixture = TestBed.createComponent(LayoutHost);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('h1').length).toBe(1);
    expect(element.querySelector('h1')?.textContent).toBe('Testseite');
    expect(element.querySelector('header a')?.getAttribute('href')).toBe('/catalogs');
    expect(element.querySelector('nav[aria-label="Brotkrumennavigation"] [aria-current="page"]')?.textContent).toBe('Testseite');
    expect(element.querySelector('header')?.textContent).toContain('Beschreibung');
    expect(element.querySelector('header')?.textContent).toContain('Zusätzlicher Header');
    expect(element.querySelector('.header-actions button')?.textContent).toBe('Aktualisieren');
    expect(element.querySelector('.body')?.textContent).toContain('Body content');
    expect(element.querySelector('footer')?.textContent).toContain('Zusätzlicher Footer');
    expect(element.querySelector('.footer-start button')?.textContent).toBe('Löschen');
    expect(element.querySelector('.footer-actions button')?.textContent).toBe('Speichern');
    expect(element.querySelector('section')?.getAttribute('aria-busy')).toBe('false');
  });

  it('creates no body while loading and renders it only after loading finishes', () => {
    const fixture = TestBed.createComponent(LayoutHost);
    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(BodyProbe.created).toBe(0);
    expect(element.querySelector('.body')).toBeNull();
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(true);
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      'Testdaten werden geladen',
    );
    expect(element.querySelector('section')?.getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector('.header-actions button')).not.toBeNull();

    fixture.componentInstance.loading.set(false);
    fixture.detectChanges();
    expect(BodyProbe.created).toBe(1);
    expect(element.querySelector('.body')).not.toBeNull();
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(false);
    expect(element.querySelector('mat-spinner')).toBeNull();
  });

  it('preserves the body instance and form values during save loading', () => {
    const fixture = TestBed.createComponent(LayoutHost);
    fixture.componentInstance.retain.set(true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('input');
    if (!input) {
      throw new Error('Expected the form input.');
    }
    input.value = 'Geändert';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    expect(element.querySelector('input')).toBe(input);
    expect(fixture.componentInstance.form.controls.name.value).toBe('Geändert');
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(false);
    expect(element.querySelector('.body')?.hasAttribute('inert')).toBe(true);
    expect(element.querySelector('footer')?.hasAttribute('inert')).toBe(true);
    fixture.componentInstance.loading.set(false);
    fixture.detectChanges();
    expect(element.querySelector('.body')?.hasAttribute('inert')).toBe(false);
    expect(element.querySelector('footer')?.hasAttribute('inert')).toBe(false);
    expect(BodyProbe.created).toBe(1);
    expect(input.value).toBe('Geändert');
  });

  it('prioritizes an error over empty and success and optionally retains an editable body', () => {
    const fixture = TestBed.createComponent(LayoutHost);
    fixture.componentInstance.error.set('Fehler beim Laden');
    fixture.componentInstance.empty.set(true);
    fixture.componentInstance.success.set('Veralteter Erfolg');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toBe('Fehler beim Laden');
    expect(element.textContent).not.toContain('Veralteter Erfolg');
    expect(element.textContent).not.toContain('Keine Testdaten');
    expect(BodyProbe.created).toBe(0);
    fixture.componentInstance.hideOnError.set(false);
    fixture.detectChanges();
    expect(element.querySelector('.body')).not.toBeNull();
    expect(element.querySelector<HTMLElement>('footer')?.hidden).toBe(false);
  });

  it('handles empty, success and information messages without page-specific conditionals', () => {
    const fixture = TestBed.createComponent(LayoutHost);
    fixture.componentInstance.empty.set(true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent).toBe('Keine Testdaten');
    expect(BodyProbe.created).toBe(0);
    fixture.componentInstance.empty.set(false);
    fixture.componentInstance.success.set('Gespeichert');
    fixture.componentInstance.info.set('Hinweis');
    fixture.detectChanges();
    expect(
      Array.from(element.querySelectorAll('[role="status"]'), (node) => node.textContent),
    ).toEqual(['Gespeichert', 'Hinweis']);
    expect(element.querySelector('.body')).not.toBeNull();
  });

  it('submits the outer reactive form from the projected footer action', () => {
    const fixture = TestBed.createComponent(LayoutHost);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.footer-actions button')?.click();
    expect(fixture.componentInstance.submissions).toBe(1);
    element.querySelector<HTMLButtonElement>('.header-actions button')?.click();
    expect(fixture.componentInstance.submissions).toBe(1);
  });
});
