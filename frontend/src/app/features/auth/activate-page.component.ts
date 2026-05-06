import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/ui/app-icon.component';

@Component({
  selector: 'app-activate-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppIconComponent, TranslateModule],
  template: `
    <section class="auth-shell">
      <article class="shell-card auth-aside">
        <span class="auth-kicker">
          <app-icon name="sparkles" [size]="16"></app-icon>
          {{ 'auth.activate.aside.kicker' | translate }}
        </span>
        <div class="auth-summary">
          <h1>{{ 'auth.activate.aside.title' | translate }}</h1>
          <p class="subtle">
            {{ 'auth.activate.aside.subtitle' | translate }}
          </p>
        </div>

        <ul class="auth-points">
          <li>
            <app-icon name="login" [size]="16"></app-icon>
            <span>{{ 'auth.activate.aside.points.otp' | translate }}</span>
          </li>
          <li>
            <app-icon name="account" [size]="16"></app-icon>
            <span>{{ 'auth.activate.aside.points.login' | translate }}</span>
          </li>
        </ul>
      </article>

      <article class="shell-card auth-form-card">
        <div class="auth-summary">
          <span class="eyebrow">{{ 'auth.activate.kicker' | translate }}</span>
          <h2>{{ 'auth.activate.title' | translate }}</h2>
          <p class="subtle">{{ 'auth.activate.subtitle' | translate }}</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid" novalidate>
          <label>
            {{ 'auth.fields.email' | translate }}
            <div class="input-shell">
              <app-icon name="account" [size]="16"></app-icon>
              <input type="email" formControlName="email">
            </div>
            <span class="field-error" *ngIf="form.controls.email.invalid && form.controls.email.touched">{{ 'auth.errors.emailInvalid' | translate }}</span>
          </label>

          <label>
            {{ 'auth.fields.otpCode' | translate }}
            <div class="input-shell">
              <app-icon name="command" [size]="16"></app-icon>
              <input type="text" formControlName="otpCode" maxlength="10">
            </div>
            <span class="field-error" *ngIf="form.controls.otpCode.invalid && form.controls.otpCode.touched">{{ 'auth.errors.otpRequired' | translate }}</span>
          </label>

          <button class="primary-button" type="submit" [disabled]="form.invalid || submitting">
            {{ (submitting ? 'auth.activate.activating' : 'auth.activate.action') | translate }}
          </button>
        </form>

        <p class="feedback success" *ngIf="message">{{ message }}</p>
        <p class="feedback error" *ngIf="error">{{ error }}</p>
        <div class="inline-actions">
          <a class="secondary-link" routerLink="/login">{{ 'auth.activate.goToLogin' | translate }}</a>
        </div>
      </article>
    </section>
  `
})
export class ActivatePageComponent {
  submitting = false;
  message = '';
  error = '';

  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    otpCode: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  });

  constructor(
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly translate: TranslateService
  ) {
    this.form.patchValue({
      email: this.route.snapshot.queryParamMap.get('email') ?? '',
      otpCode: this.route.snapshot.queryParamMap.get('otp') ?? ''
    });
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting = true;
    this.message = '';
    this.error = '';

    this.authService.activate(this.form.getRawValue()).subscribe({
      next: () => {
        this.message = this.translate.instant('auth.activate.success');
        setTimeout(() => void this.router.navigate(['/login']), 800);
      },
      error: (errorResponse) => {
        this.error = errorResponse?.error?.message ?? this.translate.instant('auth.activate.error');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      }
    });
  }
}
