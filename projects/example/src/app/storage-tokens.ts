import { InjectionToken } from '@angular/core';
import { BaseStorageService } from 'h5webstorage';

/**
 * Injection token used by reusable demo components (To Do and Groceries) so the same component
 * can operate against either a prefix-scoped `LocalStorage` or `SessionStorage` instance.
 */
export const SCOPED_STORAGE = new InjectionToken<BaseStorageService>('SCOPED_STORAGE');
