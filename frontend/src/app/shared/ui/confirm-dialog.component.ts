import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AppIconComponent } from './app-icon.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, AppIconComponent],
  template: `
    <div class="modal-backdrop" *ngIf="open" (click)="cancelled.emit()">
      <div class="modal-card" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-icon" [class.danger]="tone === 'danger'">
          <app-icon [name]="tone === 'danger' ? 'alert' : 'sparkles'" [size]="18"></app-icon>
        </div>

        <div class="modal-copy">
          <h3>{{ title }}</h3>
          <p class="subtle">{{ message }}</p>
        </div>

        <div class="modal-actions">
          <button class="ghost-button" type="button" (click)="cancelled.emit()">{{ cancelLabel }}</button>
          <button class="primary-button" [class.danger-button]="tone === 'danger'" type="button" (click)="confirmed.emit()">
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm action';
  @Input() message = 'Please confirm that you want to continue.';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() tone: 'default' | 'danger' = 'danger';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
