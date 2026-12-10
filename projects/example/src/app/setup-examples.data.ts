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

export const SETUP_GUIDES: Record<BootstrapModeId, SetupModeGuide> = {
  'standalone-zoneless': {
    id: 'standalone-zoneless',
    title: 'Standalone · Zoneless',
    subtitle:
      'Recommended Angular 22 default. Register provideWebStorage() in app.config.ts with no zone.js polyfill required.',
    providerApi: 'provideWebStorage()',
    bootstrapApi: 'bootstrapApplication()',
    changeDetection: 'Zoneless (Angular 22 default)',
    files: [
      {
        filename: 'src/app/app.config.ts',
        role: 'Register providers',
        code: `import { ApplicationConfig } from '@angular/core';
import { provideWebStorage } from 'h5webstorage';

export const appConfig: ApplicationConfig = {
  providers: [
    provideWebStorage(),
  ],
};`,
      },
      {
        filename: 'src/main.ts',
        role: 'Bootstrap standalone root',
        code: `import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));`,
      },
    ],
  },

  'standalone-zone': {
    id: 'standalone-zone',
    title: 'Standalone · Zone.js',
    subtitle:
      'Standalone application using Zone.js change detection. Include zone.js in angular.json polyfills and call provideZoneChangeDetection() alongside provideWebStorage().',
    providerApi: 'provideWebStorage()',
    bootstrapApi: 'bootstrapApplication()',
    changeDetection: 'Zone.js (provideZoneChangeDetection + polyfill)',
    files: [
      {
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
      },
      {
        filename: 'src/app/app.config.ts',
        role: 'Register Zone.js & storage providers',
        code: `import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideWebStorage } from 'h5webstorage';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideWebStorage(),
  ],
};`,
      },
      {
        filename: 'src/main.ts',
        role: 'Bootstrap standalone root',
        code: `import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));`,
      },
    ],
  },

  'ngmodule-zoneless': {
    id: 'ngmodule-zoneless',
    title: 'NgModule · Zoneless',
    subtitle:
      'NgModule application running zoneless (no zone.js polyfill). Import WebStorageModule.forRoot() in your root AppModule.',
    providerApi: 'WebStorageModule.forRoot()',
    bootstrapApi: 'platformBrowser().bootstrapModule()',
    changeDetection: 'Zoneless (Angular 22 default)',
    files: [
      {
        filename: 'src/app/app.module.ts',
        role: 'Import WebStorageModule.forRoot()',
        code: `import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { WebStorageModule } from 'h5webstorage';
import { AppComponent } from './app.component';

@NgModule({
  declarations: [AppComponent], // AppComponent uses standalone: false
  imports: [
    BrowserModule,
    WebStorageModule.forRoot(),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}`,
      },
      {
        filename: 'src/main.ts',
        role: 'Bootstrap NgModule root',
        code: `import { platformBrowser } from '@angular/platform-browser';
import { AppModule } from './app/app.module';

platformBrowser()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));`,
      },
    ],
  },

  'ngmodule-zone': {
    id: 'ngmodule-zone',
    title: 'NgModule · Zone.js',
    subtitle:
      'Classic NgModule application with Zone.js. Include zone.js in angular.json polyfills, import WebStorageModule.forRoot(), and provide provideZoneChangeDetection().',
    providerApi: 'WebStorageModule.forRoot()',
    bootstrapApi: 'platformBrowser().bootstrapModule()',
    changeDetection: 'Zone.js (provideZoneChangeDetection + polyfill)',
    files: [
      {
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
      },
      {
        filename: 'src/app/app.module.ts',
        role: 'Import WebStorageModule & enable Zone.js',
        code: `import { NgModule, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { WebStorageModule } from 'h5webstorage';
import { AppComponent } from './app.component';

@NgModule({
  declarations: [AppComponent], // AppComponent uses standalone: false
  imports: [
    BrowserModule,
    WebStorageModule.forRoot(),
  ],
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}`,
      },
      {
        filename: 'src/main.ts',
        role: 'Bootstrap NgModule root',
        code: `import { platformBrowser } from '@angular/platform-browser';
import { AppModule } from './app/app.module';

platformBrowser()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));`,
      },
    ],
  },
};
