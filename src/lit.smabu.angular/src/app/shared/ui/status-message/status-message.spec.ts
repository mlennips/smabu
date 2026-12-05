import { TestBed } from '@angular/core/testing';
import { StatusMessage } from './status-message';

describe('StatusMessage', () => {
  it.each([false, true])('labels the loading indicator in compact mode %s', (compact) => {
    TestBed.configureTestingModule({ imports: [StatusMessage] });
    const fixture = TestBed.createComponent(StatusMessage);
    fixture.componentRef.setInput('kind', 'loading');
    fixture.componentRef.setInput('message', 'Kunden werden geladen');
    fixture.componentRef.setInput('compact', compact);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe('Kunden werden geladen');
    expect(element.querySelector('mat-spinner')?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('.state')?.classList.contains('state--compact')).toBe(compact);
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([false, true])('announces errors and preserves their message in compact mode %s', (compact) => {
    TestBed.configureTestingModule({ imports: [StatusMessage] });
    const fixture = TestBed.createComponent(StatusMessage);
    fixture.componentRef.setInput('kind', 'error');
    fixture.componentRef.setInput('message', 'Netzwerkfehler');
    fixture.componentRef.setInput('compact', compact);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toBe('Netzwerkfehler');
    expect(element.querySelector('[role="alert"]')?.classList.contains('error-message')).toBe(true);
    expect(element.querySelector('mat-card') !== null).toBe(!compact);
    expect(element.querySelector('mat-spinner')).toBeNull();
  });

  it.each(['success', 'empty', 'info'])('announces %s without reporting an error', (kind) => {
    TestBed.configureTestingModule({ imports: [StatusMessage] });
    const fixture = TestBed.createComponent(StatusMessage);
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('message', 'Information zum aktuellen Zustand');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="status"]')?.textContent).toBe('Information zum aktuellen Zustand');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('mat-spinner')).toBeNull();
  });
});
