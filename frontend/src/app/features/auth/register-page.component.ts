import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/ui/app-icon.component';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppIconComponent, TranslateModule],
  template: `
    <section class="auth-shell">
      <article class="shell-card auth-aside">
        <span class="auth-kicker">
          <app-icon name="sparkles" [size]="16"></app-icon>
          {{ 'auth.register.aside.kicker' | translate }}
        </span>
        <div class="auth-summary">
          <h1>{{ 'auth.register.aside.title' | translate }}</h1>
          <p class="subtle">
            {{ 'auth.register.aside.subtitle' | translate }}
          </p>
        </div>

        <ul class="auth-points">
          <li>
            <app-icon name="customers" [size]="16"></app-icon>
            <span>{{ 'auth.register.aside.points.account' | translate }}</span>
          </li>
          <li>
            <app-icon name="sparkles" [size]="16"></app-icon>
            <span>{{ 'auth.register.aside.points.otp' | translate }}</span>
          </li>
          <li>
            <app-icon name="admin" [size]="16"></app-icon>
            <span>{{ 'auth.register.aside.points.admin' | translate }}</span>
          </li>
        </ul>
      </article>

      <article class="shell-card auth-form-card">
        <div class="auth-summary">
          <span class="eyebrow">{{ 'auth.register.kicker' | translate }}</span>
          <h2>{{ 'auth.register.title' | translate }}</h2>
          <p class="subtle">{{ 'auth.register.subtitle' | translate }}</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid auth-grid" novalidate>
          <label>
            {{ 'auth.fields.fullName' | translate }}
            <div class="input-shell">
              <app-icon name="account" [size]="16"></app-icon>
              <input type="text" formControlName="fullName" [placeholder]="'auth.placeholders.fullName' | translate">
            </div>
            <span class="field-error" *ngIf="form.controls.fullName.invalid && form.controls.fullName.touched">{{ 'auth.errors.fullNameRequired' | translate }}</span>
          </label>

          <label>
            {{ 'auth.fields.phone' | translate }}
            <input type="text" formControlName="phone" [placeholder]="'auth.placeholders.phone' | translate">
            <span class="field-hint">{{ 'auth.register.phoneHint' | translate }}</span>
          </label>

          <label class="span-2">
            {{ 'auth.fields.email' | translate }}
            <div class="input-shell">
              <app-icon name="login" [size]="16"></app-icon>
              <input type="email" formControlName="email" [placeholder]="'auth.placeholders.email' | translate">
            </div>
            <span class="field-error" *ngIf="form.controls.email.invalid && form.controls.email.touched">{{ 'auth.errors.emailInvalid' | translate }}</span>
          </label>

          <label class="span-2">
            {{ 'auth.fields.password' | translate }}
            <div class="input-shell">
              <app-icon name="admin" [size]="16"></app-icon>
              <input type="password" formControlName="password" [placeholder]="'auth.placeholders.passwordMin' | translate">
            </div>
            <span class="field-error" *ngIf="form.controls.password.invalid && form.controls.password.touched">{{ 'auth.errors.passwordMin' | translate }}</span>
          </label>

          <button class="primary-button span-2" type="submit" [disabled]="form.invalid || submitting">
            {{ (submitting ? 'auth.register.creating' : 'auth.register.createAccount') | translate }}
          </button>
        </form>

        <div class="feedback success" *ngIf="otpCode">
          {{ 'auth.register.otpDebug' | translate }} <code>{{ otpCode }}</code>
        </div>
        <p class="feedback error" *ngIf="error">{{ error }}</p>
        <div class="inline-actions">
          <a class="secondary-link" routerLink="/login">{{ 'auth.backToLogin' | translate }}</a>
        </div>
      </article>
    </section>
  `
})
export class RegisterPageComponent {
  submitting = false;
  otpCode = '';
  error = '';

  readonly form = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly translate: TranslateService
  ) {}

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting = true;
    this.error = '';
    this.otpCode = '';

    this.authService.register(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.otpCode = response.debugOtp ?? '';
        void this.router.navigate(['/activate'], {
          queryParams: { email: response.email, otp: response.debugOtp ?? '' }
        });
      },
      error: (errorResponse) => {
        this.error = errorResponse?.error?.message ?? this.translate.instant('auth.register.error');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      }
    });
  }
}
