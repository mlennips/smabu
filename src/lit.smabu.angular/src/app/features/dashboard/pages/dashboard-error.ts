import { SwaggerException } from '../../../api/generated/smabu-api-client';

export function dashboardErrorMessage(error: unknown): string {
  if (error instanceof SwaggerException) {
    if (error.status === 401) return 'Die Anmeldung ist abgelaufen oder wurde nicht akzeptiert. Bitte melden Sie sich erneut an.';
    if (error.status === 403) return 'Für das Dashboard fehlt die erforderliche Berechtigung.';
    if (error.status === 0) return 'Die API ist nicht erreichbar. Bitte prüfen Sie, ob sie gestartet ist.';
    return `Das Dashboard konnte nicht geladen werden (HTTP ${error.status}). Bitte prüfen Sie die API-Protokolle.`;
  }
  return error instanceof Error ? error.message : 'Das Dashboard konnte nicht geladen werden. Bitte versuchen Sie es erneut.';
}
