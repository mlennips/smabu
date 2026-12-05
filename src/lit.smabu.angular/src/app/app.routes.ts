import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard-page').then((page) => page.DashboardPage),
    title: 'Übersicht | Smabu',
  },
  {
    path: 'project-info',
    loadComponent: () => import('./pages/project-info-page').then((page) => page.ProjectInfoPage),
    title: 'Projektinfo | Smabu',
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login-page').then((page) => page.LoginPage),
    title: 'Anmeldung | Smabu',
  },
  {
    path: 'customers',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/customers-page').then((page) => page.CustomersPage),
    title: 'Kunden | Smabu',
  },
  {
    path: 'customers/new',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/customer-editor-page').then((page) => page.CustomerEditorPage),
    title: 'Kunden anlegen | Smabu',
  },
  {
    path: 'customers/:customerId',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/customer-editor-page').then((page) => page.CustomerEditorPage),
    title: 'Kunde bearbeiten | Smabu',
  },
  { path: '**', redirectTo: 'dashboard' },
];
