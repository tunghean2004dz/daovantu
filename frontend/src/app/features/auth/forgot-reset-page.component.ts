import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/ui/app-icon.component';

@Component({
  selector: 'app-forgot-reset-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppIconComponent, TranslateModule],
  template: `
    <section class="auth-shell">
      <article class="shell-card auth-aside">
        <span class="auth-kicker">
          <app-icon name="sparkles" [size]="16"></app-icon>
          {{ 'auth.recovery.aside.kicker' | translate }}
        </span>
        <div class="auth-summary">
          <h1>{{ 'auth.recovery.aside.title' | translate }}</h1>
          <p class="subtle">
            {{ 'auth.recovery.aside.subtitle' | translate }}
          </p>
        </div>

        <ul class="auth-points">
          <li>
            <app-icon name="alert" [size]="16"></app-icon>
            <span>{{ 'auth.recovery.aside.points.protected' | translate }}</span>
          </li>
          <li>
            <app-icon name="login" [size]="16"></app-icon>
            <span>{{ 'auth.recovery.aside.points.signin' | translate }}</span>
          </li>
        </ul>
      </article>

      <article class="shell-card auth-form-card">
        <div class="stack-grid compact-grid">
          <article class="shell-card">
            <div class="auth-summary">
              <span class="eyebrow">{{ 'auth.recovery.request.kicker' | translate }}</span>
              <h2>{{ 'auth.recovery.request.title' | translate }}</h2>
            </div>

            <form [formGroup]="forgotForm" (ngSubmit)="requestOtp()" class="form-grid" novalidate>
              <label>
                {{ 'auth.fields.email' | translate }}
                <div class="input-shell">
                  <app-icon name="account" [size]="16"></app-icon>
                  <input type="email" formControlName="email">
                </div>
                <span class="field-error" *ngIf="forgotForm.controls.email.invalid && forgotForm.controls.email.touched">{{ 'auth.errors.emailInvalid' | translate }}</span>
              </label>

              <button class="primary-button" type="submit" [disabled]="forgotForm.invalid || requestingOtp">
                {{ (requestingOtp ? 'auth.recovery.request.sending' : 'auth.recovery.request.send') | translate }}
              </button>
            </form>

            <div class="feedback success" *ngIf="otpCode">{{ 'auth.recovery.request.debugOtp' | translate }} <code>{{ otpCode }}</code></div>
          </article>

          <article class="shell-card">
            <div class="auth-summary">
              <span class="eyebrow">{{ 'auth.recovery.reset.kicker' | translate }}</span>
              <h2>{{ 'auth.recovery.reset.title' | translate }}</h2>
            </div>

            <form [formGroup]="resetForm" (ngSubmit)="resetPassword()" class="form-grid" novalidate>
              <label>
                {{ 'auth.fields.email' | translate }}
                <div class="input-shell">
                  <app-icon name="account" [size]="16"></app-icon>
                  <input type="email" formControlName="email">
                </div>
              </label>

              <label>
                {{ 'auth.fields.otpCode' | translate }}
                <div class="input-shell">
                  <app-icon name="command" [size]="16"></app-icon>
                  <input type="text" formControlName="otpCode">
                </div>
              </label>

              <label>
                {{ 'auth.fields.newPassword' | translate }}
                <div class="input-shell">
                  <app-icon name="admin" [size]="16"></app-icon>
                  <input type="password" formControlName="newPassword">
                </div>
                <span class="field-error" *ngIf="resetForm.controls.newPassword.invalid && resetForm.controls.newPassword.touched">{{ 'auth.errors.passwordMin' | translate }}</span>
              </label>

              <button class="primary-button" type="submit" [disabled]="resetForm.invalid || resettingPassword">
                {{ (resettingPassword ? 'auth.recovery.reset.resetting' : 'auth.recovery.reset.action') | translate }}
              </button>
            </form>

            <p class="feedback success" *ngIf="message">{{ message }}</p>
            <p class="feedback error" *ngIf="error">{{ error }}</p>
            <div class="inline-actions">
              <a class="secondary-link" routerLink="/login">{{ 'auth.backToLogin' | translate }}</a>
            </div>
          </article>
        </div>
      </article>
    </section>
  `
})
export class ForgotResetPageComponent {
  requestingOtp = false;
  resettingPassword = false;
  otpCode = '';
  message = '';
  error = '';

  readonly forgotForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] })
  });

  readonly resetForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    otpCode: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    newPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  constructor(private readonly authService: AuthService, private readonly translate: TranslateService) {}

  requestOtp(): void {
    if (this.forgotForm.invalid) {
      return;
    }

    this.requestingOtp = true;
    this.otpCode = '';
    this.error = '';

    this.authService.forgotPassword(this.forgotForm.getRawValue()).subscribe({
      next: (response) => {
        this.otpCode = response.debugOtp ?? '';
        this.resetForm.patchValue({ email: response.email, otpCode: response.debugOtp ?? '' });
      },
      error: (errorResponse) => {
        this.error = errorResponse?.error?.message ?? this.translate.instant('auth.recovery.request.error');
        this.requestingOtp = false;
      },
      complete: () => {
        this.requestingOtp = false;
      }
    });
  }

  resetPassword(): void {
    if (this.resetForm.invalid) {
      return;
    }

    this.resettingPassword = true;
    this.message = '';
    this.error = '';

    this.authService.resetPassword(this.resetForm.getRawValue()).subscribe({
      next: () => {
        this.message = this.translate.instant('auth.recovery.reset.success');
      },
      error: (errorResponse) => {
        this.error = errorResponse?.error?.message ?? this.translate.instant('auth.recovery.reset.error');
        this.resettingPassword = false;
      },
      complete: () => {
        this.resettingPassword = false;
      }
    });
  }
}
