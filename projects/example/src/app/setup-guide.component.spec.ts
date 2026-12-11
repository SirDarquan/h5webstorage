import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BOOTSTRAP_MODE } from './bootstrap-mode';
import { INSTALL_COMMAND } from './setup-examples.data';
import { SetupGuide } from './setup-guide.component';

describe('SetupGuide', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should default to the currently running BOOTSTRAP_MODE (standalone-zoneless)', async () => {
    TestBed.configureTestingModule({
      imports: [SetupGuide],
    });

    const fixture = TestBed.createComponent(SetupGuide);
    await fixture.whenStable();

    expect(fixture.componentInstance.selectedMode()).toBe('standalone-zoneless');
    expect(fixture.nativeElement.textContent).toContain('Running now');
    expect(fixture.nativeElement.querySelector('.switch-mode-link')).toBeNull();

    const filenames = Array.from(
      fixture.nativeElement.querySelectorAll('.setup-files .code-filename'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(filenames).toEqual(['src/app/app.config.ts', 'src/main.ts']);
    expect(fixture.nativeElement.textContent).toContain('provideWebStorage()');
    expect(fixture.nativeElement.textContent).toContain('bootstrapApplication');
  });

  it('should default to an overridden BOOTSTRAP_MODE (ngmodule-zone)', async () => {
    TestBed.configureTestingModule({
      imports: [SetupGuide],
      providers: [{ provide: BOOTSTRAP_MODE, useValue: 'ngmodule-zone' }],
    });

    const fixture = TestBed.createComponent(SetupGuide);
    await fixture.whenStable();

    expect(fixture.componentInstance.selectedMode()).toBe('ngmodule-zone');
    expect(fixture.nativeElement.textContent).toContain('Running now');

    const filenames = Array.from(
      fixture.nativeElement.querySelectorAll('.setup-files .code-filename'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(filenames).toEqual(['angular.json', 'src/app/app.module.ts', 'src/main.ts']);
    expect(fixture.nativeElement.textContent).toContain('WebStorageModule.forRoot()');
    expect(fixture.nativeElement.textContent).toContain('provideZoneChangeDetection');
  });

  it('should switch across all 4 bootstrap modes and show live-switch links for non-active modes', async () => {
    TestBed.configureTestingModule({
      imports: [SetupGuide],
    });

    const fixture = TestBed.createComponent(SetupGuide);
    await fixture.whenStable();

    const modeButtons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.setup-mode-btn');
    expect(modeButtons).toHaveLength(4);

    // Standalone · Zone.js
    modeButtons[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.selectedMode()).toBe('standalone-zone');
    let filenames = Array.from(
      fixture.nativeElement.querySelectorAll('.setup-files .code-filename'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(filenames).toEqual(['angular.json', 'src/app/app.config.ts', 'src/main.ts']);
    let switchLink: HTMLAnchorElement | null =
      fixture.nativeElement.querySelector('.switch-mode-link');
    expect(switchLink?.getAttribute('href')).toBe('./standalone-zone/');

    // NgModule · Zoneless
    modeButtons[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.selectedMode()).toBe('ngmodule-zoneless');
    filenames = Array.from(
      fixture.nativeElement.querySelectorAll('.setup-files .code-filename'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(filenames).toEqual(['src/app/app.module.ts', 'src/main.ts']);
    switchLink = fixture.nativeElement.querySelector('.switch-mode-link');
    expect(switchLink?.getAttribute('href')).toBe('./ngmodule-zoneless/');

    // NgModule · Zone.js
    modeButtons[3].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.selectedMode()).toBe('ngmodule-zone');
    filenames = Array.from(
      fixture.nativeElement.querySelectorAll('.setup-files .code-filename'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(filenames).toEqual(['angular.json', 'src/app/app.module.ts', 'src/main.ts']);
    switchLink = fixture.nativeElement.querySelector('.switch-mode-link');
    expect(switchLink?.getAttribute('href')).toBe('./ngmodule-zone/');
  });

  it('should copy snippets to clipboard and reset the Copied! state after timeout', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    TestBed.configureTestingModule({
      imports: [SetupGuide],
    });

    const fixture = TestBed.createComponent(SetupGuide);
    fixture.detectChanges();

    const installCopyBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.setup-install-cmd .copy-btn',
    );
    installCopyBtn.click();
    await Promise.resolve();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith(INSTALL_COMMAND);
    expect(fixture.componentInstance.copiedKey()).toBe('install');
    expect(installCopyBtn.textContent?.trim()).toBe('Copied!');

    // Clicking again while timer is active resets the previous timer
    await fixture.componentInstance.copySnippet('tsconfig', '{}');
    expect(fixture.componentInstance.copiedKey()).toBe('tsconfig');

    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(fixture.componentInstance.copiedKey()).toBeNull();
    expect(installCopyBtn.textContent?.trim()).toBe('Copy');
  });

  it('should clear pending copy timer on destroy', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    TestBed.configureTestingModule({
      imports: [SetupGuide],
    });

    const fixture = TestBed.createComponent(SetupGuide);
    fixture.detectChanges();

    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    await fixture.componentInstance.copySnippet('install', INSTALL_COMMAND);
    fixture.destroy();
    expect(clearSpy).toHaveBeenCalled();
  });

  it('should handle missing clipboard gracefully', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });

    TestBed.configureTestingModule({
      imports: [SetupGuide],
    });

    const fixture = TestBed.createComponent(SetupGuide);
    await fixture.whenStable();

    await expect(
      fixture.componentInstance.copySnippet('install', INSTALL_COMMAND),
    ).resolves.toBeUndefined();
    expect(fixture.componentInstance.copiedKey()).toBeNull();
  });
});
