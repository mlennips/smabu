import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { API_BASE_URL } from './generated/smabu-api-client';
import { environment } from '../environments/environment';

export function provideSmabuApiClients(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: API_BASE_URL, useValue: environment.apiBaseUrl },
  ]);
}
