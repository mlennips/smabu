import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { PageBody, PageLayout } from '../../../shared/ui/page-layout/page-layout';

@Component({
  selector: 'app-project-info-page',
  imports: [MatCardModule, PageBody, PageLayout],
  templateUrl: './project-info-page.html',
  styleUrl: './project-info-page.scss',
})
export class ProjectInfoPage {}
