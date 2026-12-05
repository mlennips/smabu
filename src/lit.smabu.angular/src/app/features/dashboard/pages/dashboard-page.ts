import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-dashboard-page',
  imports: [MatButtonModule, MatCardModule, RouterLink, PageBody, PageLayout],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {}
