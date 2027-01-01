import { NgTemplateOutlet } from '@angular/common';
import { Component, contentChild, Directive, inject, Input, TemplateRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusMessage } from '../status-message/status-message';

@Directive({ selector: 'ng-template[appPageBody]' })
export class PageBody {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'app-page-layout',
  imports: [NgTemplateOutlet, RouterLink, StatusMessage],
  templateUrl: './page-layout.html',
  styleUrl: './page-layout.scss',
})
export class PageLayout {
  @Input({ required: true }) title = '';
  @Input() eyebrow = '';
  @Input() eyebrowLink: string | null = null;
  @Input() subtitle: string | null = null;
  @Input() isLoading = false;
  @Input() loadingMessage = 'Bitte warten';
  @Input() retainBodyWhileLoading = false;
  @Input() hideBodyOnError = true;
  @Input() error: string | null = null;
  @Input() success: string | null = null;
  @Input() info: string | null = null;
  @Input() isEmpty = false;
  @Input() emptyMessage = 'Keine Daten vorhanden.';
  readonly body = contentChild.required(PageBody);

  get showBody(): boolean {
    return (
      (!this.isLoading || this.retainBodyWhileLoading) &&
      !(this.error && this.hideBodyOnError) &&
      !(!this.isLoading && !this.error && this.isEmpty)
    );
  }
}
