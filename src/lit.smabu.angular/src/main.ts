import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { handlePopupCallback, isPopupCallback } from './app/core/auth/popup-callback';

if (isPopupCallback(window.location, window.opener !== null || window.parent !== window)) {
  handlePopupCallback().catch((error: unknown) => {
    console.error('Microsoft-Anmeldung: Callback konnte nicht verarbeitet werden.', error);
    document.body.textContent = 'Die Microsoft-Anmeldung konnte nicht abgeschlossen werden. Bitte schließen Sie dieses Fenster und versuchen Sie es erneut.';
  });
} else {
  bootstrapApplication(App, appConfig)
    .catch((error: unknown) => console.error(error));
}
