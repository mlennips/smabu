import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideSmabuApiClients } from './api/api-client.providers';
import { apiAuthInterceptor } from './core/auth/api-auth.interceptor';
import { AuthService } from './core/auth/auth.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => inject(AuthService).initialize()),
    provideHttpClient(withInterceptors([apiAuthInterceptor])),
    provideSmabuApiClients(),
    provideRouter(routes),
  ],
};
