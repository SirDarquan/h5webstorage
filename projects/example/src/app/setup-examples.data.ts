import { BootstrapModeId } from './bootstrap-mode';

export interface SetupFileSnippet {
  readonly filename: string;
  readonly role: string;
  readonly code: string;
}

export interface SetupModeGuide {
  readonly id: BootstrapModeId;
  readonly title: string;
  readonly subtitle: string;
  readonly providerApi: string;
  readonly bootstrapApi: string;
  readonly changeDetection: string;
  readonly files: readonly SetupFileSnippet[];
}

export const INSTALL_COMMAND = 'npm install h5webstorage';

export const TSCONFIG_SNIPPET = `{
  "compilerOptions": {
    "useDefineForClassFields": false
  }
}`;

const ZONELESS_CD = 'Zoneless (Angular 22 default)';
const ZONE_CD = 'Zone.js (provideZoneChangeDetection + polyfill)';

const ANGULAR_JSON_ZONE_FILE: SetupFileSnippet = {
  filename: 'angular.json',
  role: 'Include zone.js polyfill',
  code: `{
  "projects": {
    "my-app": {
      "architect": {
        "build": {
          "options": {
            "polyfills": ["zone.js"]
          }
        }
      }
    }
  }
}`,
};

const STANDALONE_MAIN_FILE: SetupFileSnippet = {
  filename: 'src/main.ts',
  role: 'Bootstrap standalone root',
  code: `import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));`,
};

const NGMODULE_MAIN_FILE: SetupFileSnippet = {
  filename: 'src/main.ts',
  role: 'Bootstrap NgModule root',
  code: `import { platformBrowser } from '@angular/platform-browser';
import { AppModule } from './app/app.module';

platformBrowser()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));`,
};

function createAppConfigFile(withZone: boolean): SetupFileSnippet {
  const coreImports = withZone
    ? 'ApplicationConfig, provideZoneChangeDetection'
    : 'ApplicationConfig';
  const providers = withZone
    ? '    provideZoneChangeDetection({ eventCoalescing: true }),\n    provideWebStorage(),'
    : '    provideWebStorage(),';

  return {
    filename: 'src/app/app.config.ts',
    role: withZone ? 'Register Zone.js & storage providers' : 'Register providers',
    code: `import { ${coreImports} } from '@angular/core';
import { provideWebStorage } from 'h5webstorage';

export const appConfig: ApplicationConfig = {
  providers: [
${providers}
  ],
};`,
  };
}

function createAppModuleFile(withZone: boolean): SetupFileSnippet {
  const coreImports = withZone ? 'NgModule, provideZoneChangeDetection' : 'NgModule';
  const providersBlock = withZone
    ? `\n  providers: [\n    provideZoneChangeDetection({ eventCoalescing: true }),\n  ],`
    : '';

  return {
    filename: 'src/app/app.module.ts',
    role: withZone
      ? 'Import WebStorageModule & enable Zone.js'
      : 'Import WebStorageModule.forRoot()',
    code: `import { ${coreImports} } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { WebStorageModule } from 'h5webstorage';
import { AppComponent } from './app.component';

@NgModule({
  declarations: [AppComponent], // AppComponent uses standalone: false
  imports: [
    BrowserModule,
    WebStorageModule.forRoot(),
  ],${providersBlock}
  bootstrap: [AppComponent],
})
export class AppModule {}`,
  };
}

export const SETUP_GUIDES: Record<BootstrapModeId, SetupModeGuide> = {
  'standalone-zoneless': {
    id: 'standalone-zoneless',
    title: 'Standalone · Zoneless',
    subtitle:
      'Recommended Angular 22 default. Register provideWebStorage() in app.config.ts with no zone.js polyfill required.',
    providerApi: 'provideWebStorage()',
    bootstrapApi: 'bootstrapApplication()',
    changeDetection: ZONELESS_CD,
    files: [createAppConfigFile(false), STANDALONE_MAIN_FILE],
  },

  'standalone-zone': {
    id: 'standalone-zone',
    title: 'Standalone · Zone.js',
    subtitle:
      'Standalone application using Zone.js change detection. Include zone.js in angular.json polyfills and call provideZoneChangeDetection() alongside provideWebStorage().',
    providerApi: 'provideWebStorage()',
    bootstrapApi: 'bootstrapApplication()',
    changeDetection: ZONE_CD,
    files: [ANGULAR_JSON_ZONE_FILE, createAppConfigFile(true), STANDALONE_MAIN_FILE],
  },

  'ngmodule-zoneless': {
    id: 'ngmodule-zoneless',
    title: 'NgModule · Zoneless',
    subtitle:
      'NgModule application running zoneless (no zone.js polyfill). Import WebStorageModule.forRoot() in your root AppModule.',
    providerApi: 'WebStorageModule.forRoot()',
    bootstrapApi: 'platformBrowser().bootstrapModule()',
    changeDetection: ZONELESS_CD,
    files: [createAppModuleFile(false), NGMODULE_MAIN_FILE],
  },

  'ngmodule-zone': {
    id: 'ngmodule-zone',
    title: 'NgModule · Zone.js',
    subtitle:
      'Classic NgModule application with Zone.js. Include zone.js in angular.json polyfills, import WebStorageModule.forRoot(), and provide provideZoneChangeDetection().',
    providerApi: 'WebStorageModule.forRoot()',
    bootstrapApi: 'platformBrowser().bootstrapModule()',
    changeDetection: ZONE_CD,
    files: [ANGULAR_JSON_ZONE_FILE, createAppModuleFile(true), NGMODULE_MAIN_FILE],
  },
};
