import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { unsavedChangesGuard } from './shared/ui/unsaved-changes';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/pages/dashboard-page').then((page) => page.DashboardPage),
    title: 'Übersicht | Smabu',
  },
  {
    path: 'project-info',
    loadComponent: () => import('./features/project-info/pages/project-info-page').then((page) => page.ProjectInfoPage),
    title: 'Projektinfo | Smabu',
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login-page').then((page) => page.LoginPage),
    title: 'Anmeldung | Smabu',
  },
  {
    path: 'customers',
    canActivate: [authGuard],
    loadComponent: () => import('./features/customers/pages/customer-list-page').then((page) => page.CustomerListPage),
    title: 'Kunden | Smabu',
  },
  {
    path: 'customers/new',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/customers/pages/customer-create-page').then((page) => page.CustomerCreatePage),
    title: 'Kunden anlegen | Smabu',
  },
  {
    path: 'customers/:customerId',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/customers/pages/customer-edit-page').then((page) => page.CustomerEditPage),
    title: 'Kunde bearbeiten | Smabu',
  },
  {
    path: 'catalogs',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/catalogs/pages/catalog-overview-page').then((page) => page.CatalogOverviewPage),
    title: 'Katalog | Smabu',
  },
  {
    path: 'catalogs/:catalogId/groups/new',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/catalogs/pages/catalog-group-create-page').then((page) => page.CatalogGroupCreatePage),
    title: 'Gruppe anlegen | Smabu',
  },
  {
    path: 'catalogs/:catalogId/groups/:catalogGroupId',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/catalogs/pages/catalog-group-edit-page').then((page) => page.CatalogGroupEditPage),
    title: 'Gruppe bearbeiten | Smabu',
  },
  {
    path: 'catalogs/:catalogId/groups/:catalogGroupId/items/new',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/catalogs/pages/catalog-item-create-page').then((page) => page.CatalogItemCreatePage),
    title: 'Artikel anlegen | Smabu',
  },
  {
    path: 'catalogs/:catalogId/items/:catalogItemId',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/catalogs/pages/catalog-item-edit-page').then((page) => page.CatalogItemEditPage),
    title: 'Artikel bearbeiten | Smabu',
  },
  {
    path: 'offers',
    canActivate: [authGuard],
    loadComponent: () => import('./features/offers/pages/offer-list-page').then((page) => page.OfferListPage),
    title: 'Angebote | Smabu',
  },
  {
    path: 'offers/new',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/offers/pages/offer-create-page').then((page) => page.OfferCreatePage),
    title: 'Angebot anlegen | Smabu',
  },
  {
    path: 'offers/:offerId/items/new',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/offers/pages/offer-item-editor-page').then((page) => page.OfferItemEditorPage),
    title: 'Angebotsposition anlegen | Smabu',
  },
  {
    path: 'offers/:offerId/items/:itemId',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/offers/pages/offer-item-editor-page').then((page) => page.OfferItemEditorPage),
    title: 'Angebotsposition bearbeiten | Smabu',
  },
  {
    path: 'offers/:offerId',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/offers/pages/offer-detail-page').then((page) => page.OfferDetailPage),
    title: 'Angebot bearbeiten | Smabu',
  },
  { path: '**', redirectTo: 'dashboard' },
];
