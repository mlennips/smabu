import { Component, Input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-status-message',
  imports: [MatCardModule, MatProgressSpinnerModule],
  templateUrl: './status-message.html',
  styleUrl: './status-message.scss',
})
export class StatusMessage {
  @Input() kind: 'loading' | 'error' | 'success' | 'empty' | 'info' = 'empty';
  @Input({ required: true }) message: string | null = null;
  @Input() compact = false;
}
