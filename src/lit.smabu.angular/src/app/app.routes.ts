import { Routes } from '@angular/router';
import { DashboardPage } from './pages/dashboard-page';
import { ProjectInfoPage } from './pages/project-info-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPage, title: 'Übersicht | Smabu' },
  { path: 'project-info', component: ProjectInfoPage, title: 'Projektinfo | Smabu' },
  { path: '**', redirectTo: 'dashboard' },
];
