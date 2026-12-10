import { InjectionToken } from '@angular/core';

export type BootstrapModeId =
  'standalone-zoneless' | 'standalone-zone' | 'ngmodule-zoneless' | 'ngmodule-zone';

export interface BootstrapModeOption {
  readonly id: BootstrapModeId;
  readonly label: string;
  readonly subpath: string;
}

export const BOOTSTRAP_MODES: readonly BootstrapModeOption[] = [
  { id: 'standalone-zoneless', label: 'Standalone · Zoneless', subpath: '' },
  { id: 'standalone-zone', label: 'Standalone · Zone.js', subpath: 'standalone-zone' },
  { id: 'ngmodule-zoneless', label: 'NgModule · Zoneless', subpath: 'ngmodule-zoneless' },
  { id: 'ngmodule-zone', label: 'NgModule · Zone.js', subpath: 'ngmodule-zone' },
];

export const BOOTSTRAP_MODE = new InjectionToken<BootstrapModeId>('BOOTSTRAP_MODE', {
  providedIn: 'root',
  factory: () => 'standalone-zoneless',
});

export function getModeHref(current: BootstrapModeId, target: BootstrapModeOption): string {
  const currentIsRoot = current === 'standalone-zoneless';
  const prefix = currentIsRoot ? './' : '../';
  return target.subpath ? `${prefix}${target.subpath}/` : prefix;
}
