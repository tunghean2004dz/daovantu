import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type AppIconName =
  | 'home'
  | 'trips'
  | 'customers'
  | 'account'
  | 'admin'
  | 'login'
  | 'logout'
  | 'menu'
  | 'panel'
  | 'sun'
  | 'moon'
  | 'chevron-down'
  | 'sparkles'
  | 'command'
  | 'alert'
  | 'x';

@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg
      class="app-icon"
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.stroke-width]="strokeWidth"
      aria-hidden="true"
    >
      <ng-container [ngSwitch]="name">
        <ng-container *ngSwitchCase="'home'">
          <path d="M3 10.5 12 3l9 7.5"></path>
          <path d="M5.25 9.75V21h13.5V9.75"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'trips'">
          <path d="M3 16.5h18"></path>
          <path d="m6 16.5 3.75-10.5 2.25 6 3-1.5 2.25 6"></path>
          <path d="M18 7.5h3"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'customers'">
          <path d="M16.5 21v-1.5a4.5 4.5 0 0 0-4.5-4.5H7.5A4.5 4.5 0 0 0 3 19.5V21"></path>
          <path d="M9.75 10.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5Z"></path>
          <path d="M21 21v-1.5a4.5 4.5 0 0 0-3-4.245"></path>
          <path d="M15.75 3.225a3.75 3.75 0 0 1 0 7.05"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'account'">
          <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z"></path>
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'admin'">
          <path d="M12 3 4.5 6v5.25c0 4.65 3.15 8.94 7.5 9.75 4.35-.81 7.5-5.1 7.5-9.75V6L12 3Z"></path>
          <path d="m9.75 12 1.5 1.5 3-3"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'login'">
          <path d="M15 3h3a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-3"></path>
          <path d="M10.5 17.25 15.75 12 10.5 6.75"></path>
          <path d="M15.75 12H3"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'logout'">
          <path d="M9 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h3"></path>
          <path d="M13.5 17.25 18.75 12 13.5 6.75"></path>
          <path d="M18.75 12H7.5"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'menu'">
          <path d="M4 7.5h16"></path>
          <path d="M4 12h16"></path>
          <path d="M4 16.5h16"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'panel'">
          <path d="M3 5.25A2.25 2.25 0 0 1 5.25 3h13.5A2.25 2.25 0 0 1 21 5.25v13.5A2.25 2.25 0 0 1 18.75 21H5.25A2.25 2.25 0 0 1 3 18.75V5.25Z"></path>
          <path d="M9 3v18"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'sun'">
          <path d="M12 4.5v-1.5"></path>
          <path d="M12 21v-1.5"></path>
          <path d="m17.303 6.697 1.06-1.06"></path>
          <path d="m5.636 18.364 1.061-1.06"></path>
          <path d="M19.5 12H21"></path>
          <path d="M3 12h1.5"></path>
          <path d="m17.303 17.303 1.06 1.06"></path>
          <path d="m5.636 5.636 1.061 1.06"></path>
          <path d="M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'moon'">
          <path d="M20.55 14.4A8.25 8.25 0 1 1 9.6 3.45 6.75 6.75 0 0 0 20.55 14.4Z"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'chevron-down'">
          <path d="m6 9 6 6 6-6"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'sparkles'">
          <path d="m12 3 1.35 3.65L17 8l-3.65 1.35L12 13l-1.35-3.65L7 8l3.65-1.35L12 3Z"></path>
          <path d="m18.75 14.25.675 1.825 1.825.675-1.825.675-.675 1.825-.675-1.825-1.825-.675 1.825-.675.675-1.825Z"></path>
          <path d="m5.25 13.5.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'command'">
          <path d="M9 9H7.5A2.25 2.25 0 1 1 7.5 4.5H9V9Zm0 0h6V4.5h1.5a2.25 2.25 0 1 1 0 4.5H15m-6 0v6m0 0H4.5v1.5a2.25 2.25 0 1 0 4.5 0V15Zm6 0h4.5v1.5a2.25 2.25 0 1 1-4.5 0V15Z"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'alert'">
          <path d="M12 9v4.5"></path>
          <path d="M12 18h.008"></path>
          <path d="M10.29 3.86 2.82 17.1A1.5 1.5 0 0 0 4.125 19.5h15.75a1.5 1.5 0 0 0 1.305-2.4L13.71 3.86a1.5 1.5 0 0 0-2.61 0Z"></path>
        </ng-container>

        <ng-container *ngSwitchCase="'x'">
          <path d="m6 6 12 12"></path>
          <path d="M18 6 6 18"></path>
        </ng-container>
      </ng-container>
    </svg>
  `
})
export class AppIconComponent {
  @Input({ required: true }) name: AppIconName = 'home';
  @Input() size = 18;
  @Input() strokeWidth = 1.75;
}
