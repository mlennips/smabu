import { HttpClient } from '@angular/common/http';
import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  SmabuCatalogsClient,
  SmabuCommonClient,
  SmabuCustomersClient,
  SmabuOffersClient,
} from './generated/smabu-api-client';
import { environment } from '../environments/environment';

export function provideSmabuApiClients(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: SmabuCatalogsClient,
      useFactory: (http: HttpClient) => new SmabuCatalogsClient(http, environment.apiBaseUrl),
      deps: [HttpClient],
    },
    {
      provide: SmabuCommonClient,
      useFactory: (http: HttpClient) => new SmabuCommonClient(http, environment.apiBaseUrl),
      deps: [HttpClient],
    },
    {
      provide: SmabuCustomersClient,
      useFactory: (http: HttpClient) => new SmabuCustomersClient(http, environment.apiBaseUrl),
      deps: [HttpClient],
    },
    {
      provide: SmabuOffersClient,
      useFactory: (http: HttpClient) => new SmabuOffersClient(http, environment.apiBaseUrl),
      deps: [HttpClient],
    },
  ]);
}
